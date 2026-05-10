import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Trophy, RefreshCcw, CheckCircle2, AlertCircle, History, Zap, ShieldCheck, Filter, X, Calendar, UserCircle } from "lucide-react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { PermissionGate } from "@/components/PermissionGate";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const DrawsPage = () => {
  const { tenantId: userTenantId, user, userRole, isSuperAdmin, isTenantServiceAdmin, isCompliance } = useAuth();
  const [activeTab, setActiveTab] = useState("draws"); // Assuming activeTab is used for animations
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>("");
  const [isDrawing, setIsDrawing] = useState(false);
  const [isApproving, setIsApproving] = useState<string | null>(null);
  const [drawResult, setDrawResult] = useState<any[] | null>(null);
  const [pastDraws, setPastDraws] = useState<any[]>([]);
  const [selectedDrawForView, setSelectedDrawForView] = useState<any | null>(null);
  const [visibleDraws, setVisibleDraws] = useState(5);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // History Filtering State
  const [historyCampaignFilter, setHistoryCampaignFilter] = useState<string>("all");
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>("all");
  const [historyDateFrom, setHistoryDateFrom] = useState<string>("");
  const [historyDateTo, setHistoryDateTo] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const canManageTenants = isSuperAdmin || isTenantServiceAdmin;

  const fetchData = async () => {
    try {
      const tenantParam = canManageTenants ? "" : `tenantId=${userTenantId}`;
      const campaignUrl = canManageTenants ? "/campaigns?status=active" : `/campaigns?tenantId=${userTenantId}&status=active`;
      const drawsUrl = canManageTenants ? "/draws" : `/draws?tenantId=${userTenantId}`;

      const [cData, dData] = await Promise.all([
        api.get(campaignUrl),
        api.get(drawsUrl)
      ]);
      
      setCampaigns(Array.isArray(cData) ? cData : []);
      setPastDraws(Array.isArray(dData) ? dData : []);
    } catch (error) {
      console.warn("API fetch failed in Draws, using mock data", error);
      setCampaigns([
        { id: "c_001", name: "Global Cash Raffle", status: "active" },
        { id: "c_003", name: "Easter Promo", status: "active" }
      ]);
    }
  };

  useEffect(() => {
    fetchData();
  }, [userTenantId]);

  const conductDraw = async () => {
    if (!selectedCampaign) {
      toast.error("Please select a campaign first");
      return;
    }

    const campaign = campaigns.find(c => c.id === selectedCampaign);
    if (!campaign) {
      toast.error("Campaign data not found");
      return;
    }

    setIsDrawing(true);
    setDrawResult(null);

    try {
      const drawInfo = {
        campaignId: selectedCampaign,
        tenantId: campaign.tenantId || userTenantId,
        conductedBy: user?.displayName || "Admin",
      };

      const result = await api.post("/draws", drawInfo);
      
      setDrawResult(result.winners);
      toast.success("Draw conducted successfully! Awaiting compliance approval.");
      setPastDraws([result, ...pastDraws]);
    } catch (error) {
      console.error(error);
      toast.error("An error occurred during the draw");
    } finally {
      setIsDrawing(false);
    }
  };

  const approveDraw = async (drawId: string) => {
    setIsApproving(drawId);
    try {
      await api.post(`/draws/${drawId}/approve`, {
        approvedBy: user?.displayName || "Compliance Officer"
      });
      toast.success("Draw result approved successfully");
      
      // Update local state
      setPastDraws(prev => prev.map(d => 
        d.id === drawId ? { ...d, isApproved: true } : d
      ));
    } catch (error) {
      console.error(error);
      toast.error("Failed to approve draw");
    } finally {
      setIsApproving(null);
    }
  };

  const filteredDraws = pastDraws.filter(draw => {
    // Campaign filter
    if (historyCampaignFilter !== "all" && draw.campaignId !== historyCampaignFilter) return false;
    
    // Status filter
    if (historyStatusFilter === "approved" && !draw.isApproved) return false;
    if (historyStatusFilter === "pending" && draw.isApproved) return false;
    
    // Date filter
    if (draw.timestamp) {
      const drawDate = new Date(draw.timestamp);
      if (historyDateFrom && new Date(historyDateFrom) > drawDate) return false;
      if (historyDateTo) {
        const toDate = new Date(historyDateTo);
        toDate.setHours(23, 59, 59, 999); // End of day
        if (toDate < drawDate) return false;
      }
    }
    
    return true;
  });

  const resetFilters = () => {
    setHistoryCampaignFilter("all");
    setHistoryStatusFilter("all");
    setHistoryDateFrom("");
    setHistoryDateTo("");
  };

  const pendingDrawsCount = pastDraws.filter(d => !d.isApproved).length;
  const approvedDrawsCount = pastDraws.filter(d => d.isApproved).length;

  const sortedDraws = [...filteredDraws].sort((a, b) => {
    if (isCompliance) {
      if (!a.isApproved && b.isApproved) return -1;
      if (a.isApproved && !b.isApproved) return 1;
    }
    return new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime();
  });

  const handleLoadMore = () => {
    setIsLoadingMore(true);
    // Simulate short delay for professional feel
    setTimeout(() => {
      setVisibleDraws(prev => prev + 5);
      setIsLoadingMore(false);
    }, 400);
  };

  const finalDraws = sortedDraws.slice(0, visibleDraws);
  const hasMore = visibleDraws < sortedDraws.length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isCompliance ? "Compliance & Approvals" : "Draw Engine"}
          </h1>
          <p className="text-muted-foreground">
            {isCompliance 
              ? "Review, verify and approve random winner selections for all campaigns."
              : "Conduct secure random winner selections for your campaigns."}
          </p>
        </div>
        
        {isCompliance && (
          <div className="flex gap-4">
            <div className="bg-amber-50 border border-amber-100 px-4 py-2 rounded-lg">
              <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Awaiting Approval</p>
              <p className="text-2xl font-black text-amber-700">{pendingDrawsCount}</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 px-4 py-2 rounded-lg">
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Total Approved</p>
              <p className="text-2xl font-black text-emerald-700">{approvedDrawsCount}</p>
            </div>
          </div>
        )}
      </div>

      <div className={`grid gap-8 ${isCompliance ? "grid-cols-1" : "lg:grid-cols-3"}`}>
        {!isCompliance && (
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-blue-100 bg-blue-50/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-blue-600" />
                  Conduct New Draw
                </CardTitle>
                <CardDescription>
                  Select an active campaign to perform a random selection.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Campaign</label>
                  <Select value={selectedCampaign} onValueChange={setSelectedCampaign}>
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Choose a campaign..." />
                    </SelectTrigger>
                    <SelectContent>
                      {campaigns.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                      {campaigns.length === 0 && <SelectItem value="none" disabled>No active campaigns</SelectItem>}
                    </SelectContent>
                  </Select>
                </div>

                <div className="pt-4 flex justify-center">
                  <PermissionGate 
                    allowedRoles={["super_admin", "tenant_service_admin", "tenant_admin"]}
                    fallback={
                      <div className="bg-amber-50 border border-amber-100 p-4 rounded-lg flex items-center gap-3">
                        <AlertCircle className="h-5 w-5 text-amber-600" />
                        <p className="text-sm text-amber-700">Only administrators can initiate new draws.</p>
                      </div>
                    }
                  >
                    <Button 
                      size="lg" 
                      className="h-16 px-12 text-lg rounded-xl shadow-xl hover:shadow-blue-200 transition-all gap-3"
                      disabled={isDrawing || !selectedCampaign}
                      onClick={conductDraw}
                    >
                      {isDrawing ? (
                        <>
                          <RefreshCcw className="h-5 w-5 animate-spin" />
                          Selecting Winners...
                        </>
                      ) : (
                        <>
                          <Zap className="h-5 w-5 fill-current" />
                          Run Draw Now
                        </>
                      )}
                    </Button>
                  </PermissionGate>
                </div>

                {drawResult && (
                  <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="p-6 rounded-2xl bg-white border-2 border-emerald-500 shadow-lg relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Trophy className="w-24 h-24 text-emerald-600" />
                      </div>
                      <div className="flex items-center gap-3 text-emerald-600 font-bold mb-4">
                        <CheckCircle2 className="h-5 w-5" />
                        Winner Selected
                      </div>
                      {drawResult && Array.isArray(drawResult) && (drawResult || []).map((winner, idx) => (
                        <div key={idx} className="space-y-1">
                          <p className="text-sm text-muted-foreground uppercase tracking-widest font-semibold">Entry ID: {winner?.id}</p>
                          <p className="text-3xl font-black text-slate-900">{winner?.phoneNumber || "Anonymous Participant"}</p>
                          <p className="text-sm font-medium text-slate-500 mt-2">Drawn from {(campaigns || []).find(c => c.id === selectedCampaign)?.name}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="space-y-1">
                  <CardTitle>Security & Compliance</CardTitle>
                  <CardDescription>Draw integrity details.</CardDescription>
                </div>
                <ShieldCheck className="h-5 w-5 text-slate-400" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border">
                  <AlertCircle className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-slate-900">Audit Trail Active</p>
                    <p className="text-slate-500">All draws are immutable and recorded with unique cryptographic seeds for regulatory verification.</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className={isCompliance ? "space-y-6" : "space-y-6"}>
          <Card className="h-full flex flex-col border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between border-b bg-slate-50/30">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  {isCompliance ? <ShieldCheck className="h-5 w-5 text-blue-600" /> : <History className="h-5 w-5" />}
                  {isCompliance ? "Draw Approval Queue" : "Recent Draw History"}
                </CardTitle>
                <CardDescription>
                  {isCompliance ? "Review and authorize recent campaign results." : "View and filter past draws."}
                </CardDescription>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setShowFilters(!showFilters)}
                className={showFilters ? "bg-slate-100" : ""}
              >
                <Filter className="h-4 w-4" />
              </Button>
            </CardHeader>

            
            {showFilters && (
              <div className="px-6 pb-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Campaign</label>
                    <Select value={historyCampaignFilter} onValueChange={setHistoryCampaignFilter}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="All Campaigns" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Campaigns</SelectItem>
                        {campaigns.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</label>
                    <Select value={historyStatusFilter} onValueChange={setHistoryStatusFilter}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="All Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="pending">Pending Approval</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date Range</label>
                  <div className="flex items-center gap-2">
                    <Input 
                      type="date" 
                      className="h-8 text-xs" 
                      value={historyDateFrom}
                      onChange={(e) => setHistoryDateFrom(e.target.value)}
                    />
                    <span className="text-slate-300">-</span>
                    <Input 
                      type="date" 
                      className="h-8 text-xs" 
                      value={historyDateTo}
                      onChange={(e) => setHistoryDateTo(e.target.value)}
                    />
                  </div>
                </div>

                {(historyCampaignFilter !== "all" || historyStatusFilter !== "all" || historyDateFrom || historyDateTo) && (
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="h-auto p-0 text-rose-500 text-xs gap-1"
                    onClick={resetFilters}
                  >
                    <X className="h-3 w-3" /> Clear selection
                  </Button>
                )}
              </div>
            )}

            <CardContent className="p-0 flex-1 overflow-auto">
              {sortedDraws.length === 0 ? (
                <div className="text-center py-20 text-muted-foreground flex flex-col items-center gap-3">
                  <div className="p-4 rounded-full bg-muted/50">
                    <History className="h-10 w-10 text-muted/30" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium text-foreground">No records found</p>
                    <p className="text-sm">Try adjusting your filters or selection.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 p-4">
                  {finalDraws.map((draw, index) => (
                    <motion.div 
                      key={draw.id} 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={cn(
                        "p-4 rounded-xl border-2 border-transparent hover:border-primary/20 hover:bg-muted/30 transition-all group relative cursor-pointer",
                        !draw.isApproved && isCompliance ? "bg-amber-500/5 border-amber-500/20" : "bg-card border-border/50",
                        activeTab === "activity" && "animate-in fade-in"
                      )}
                      onClick={() => setSelectedDrawForView(draw)}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "p-2 rounded-lg",
                            draw.isApproved ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                          )}>
                            {draw.isApproved ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-foreground leading-none">
                              {campaigns.find(c => c.id === draw.campaignId)?.name || "Campaign Draw"}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1 uppercase tracking-wider font-semibold">
                              <Calendar className="h-3 w-3" />
                              {draw.timestamp ? new Date(draw.timestamp).toLocaleDateString() : "Recent"}
                            </p>
                          </div>
                        </div>
                        <Badge 
                          variant={draw.isApproved ? "default" : "outline"} 
                          className={cn(
                            "text-[9px] h-5 px-2 font-bold",
                            draw.isApproved ? "bg-emerald-500 hover:bg-emerald-600" : "border-amber-500/50 text-amber-600 bg-amber-500/5"
                          )}
                        >
                          {draw.isApproved ? "COMPLETED" : "PENDING"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mb-3">
                        <div className="p-2.5 rounded-lg bg-background/50 border border-border/40">
                          <p className="text-[9px] font-bold text-muted-foreground uppercase mb-1">Winning Entry</p>
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-black text-primary">
                              {draw.winners && draw.winners[0]?.phoneNumber ? "**** " + draw.winners[0].phoneNumber.slice(-4) : "Anon"}
                            </p>
                            <Trophy className={cn("h-3.5 w-3.5", draw.isApproved ? "text-amber-500" : "text-muted/40")} />
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-background/50 border border-border/40">
                          <p className="text-[9px] font-bold text-muted-foreground uppercase mb-1">Details</p>
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-black text-foreground">
                              {draw.winners?.length || 0} <span className="text-[10px] font-normal text-muted-foreground">Winners</span>
                            </p>
                            <ShieldCheck className="h-3.5 w-3.5 text-muted/40" />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] pt-1 mt-1 border-t border-border/30">
                        <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
                          <UserCircle className="h-3 w-3" />
                          By {draw.conductedBy || "System"}
                        </div>
                        <p className="font-mono text-muted-foreground/60">{draw.id.slice(0, 8)}...</p>
                      </div>

                      {isCompliance && !draw.isApproved && (
                        <div className="mt-4 pt-3 border-t border-amber-500/20">
                          <Button 
                            size="sm" 
                            className="w-full h-9 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                            onClick={(e) => {
                              e.stopPropagation();
                              approveDraw(draw.id);
                            }}
                            disabled={isApproving === draw.id}
                          >
                            {isApproving === draw.id ? (
                              <RefreshCcw className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <ShieldCheck className="h-4 w-4 mr-2" />
                            )}
                            Verify Result
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  ))}

                  {hasMore && (
                    <div className="pt-2 pb-4 text-center">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleLoadMore} 
                        disabled={isLoadingMore}
                        className="w-full max-w-[200px] border-dashed hover:border-primary hover:text-primary transition-all gap-2"
                      >
                        {isLoadingMore ? (
                          <RefreshCcw className="h-4 w-4 animate-spin" />
                        ) : (
                          <History className="h-4 w-4" />
                        )}
                        Load More Records
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>

            <Dialog open={!!selectedDrawForView} onOpenChange={(open) => !open && setSelectedDrawForView(null)}>
              <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border-none shadow-2xl">
                <DialogHeader className="p-6 bg-slate-900 text-white">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="border-slate-700 text-slate-400 uppercase font-mono text-[9px]">
                      Draw Certificate
                    </Badge>
                    {selectedDrawForView?.isApproved ? (
                      <Badge className="bg-emerald-500 border-none">Officially Verified</Badge>
                    ) : (
                      <Badge variant="outline" className="border-amber-500 text-amber-500 border-2">Awaiting Verification</Badge>
                    )}
                  </div>
                  <DialogTitle className="text-2xl font-black tracking-tight">
                    {campaigns.find(c => c.id === selectedDrawForView?.campaignId)?.name || "Campaign Result"}
                  </DialogTitle>
                  <DialogDescription className="text-slate-400 flex items-center gap-2 text-xs">
                    <Calendar className="h-3 w-3" />
                    Drawn on {selectedDrawForView?.timestamp && new Date(selectedDrawForView.timestamp).toLocaleString()}
                  </DialogDescription>
                </DialogHeader>

                <div className="p-6 space-y-6 bg-background">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 relative overflow-hidden">
                      <Trophy className="absolute -bottom-2 -right-2 h-16 w-16 text-primary/10" />
                      <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">Principle Winner</p>
                      <p className="text-2xl font-black text-foreground tracking-tighter">
                        {selectedDrawForView?.winners && selectedDrawForView.winners[0]?.phoneNumber || "Anonymous"}
                      </p>
                      <p className="text-[10px] font-mono text-muted-foreground mt-1 uppercase">Winner UUID: {selectedDrawForView?.winners && selectedDrawForView.winners[0]?.id}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 rounded-lg border bg-muted/30">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase mb-1">Draw Integrity ID</p>
                        <p className="text-[10px] font-mono text-foreground break-all">{selectedDrawForView?.id}</p>
                      </div>
                      <div className="p-3 rounded-lg border bg-muted/30">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase mb-1">Tenant Authority</p>
                        <p className="text-[10px] font-bold text-foreground uppercase">{selectedDrawForView?.tenantId || "Global"}</p>
                      </div>
                    </div>

                    {selectedDrawForView?.isApproved && (
                      <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-3">
                        <div className="flex items-center gap-2 text-emerald-600">
                          <ShieldCheck className="h-4 w-4" />
                          <p className="text-xs font-bold uppercase tracking-wide">Verification Shield Active</p>
                        </div>
                        <div className="text-[11px] text-muted-foreground space-y-1">
                          <p className="flex justify-between">
                            <span className="text-muted-foreground/60 font-medium">Approved By:</span>
                            <span className="font-bold text-foreground">{selectedDrawForView.approvedBy}</span>
                          </p>
                          <p className="flex justify-between">
                            <span className="text-muted-foreground/60 font-medium">Approval Time:</span>
                            <span className="font-bold text-foreground">{selectedDrawForView.approvedAt && new Date(selectedDrawForView.approvedAt).toLocaleString()}</span>
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {!selectedDrawForView?.isApproved && isCompliance && (
                    <Button 
                      className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow-lg shadow-emerald-500/20 gap-2"
                      onClick={() => {
                        approveDraw(selectedDrawForView.id);
                        setSelectedDrawForView(null);
                      }}
                      disabled={isApproving === selectedDrawForView?.id}
                    >
                      <ShieldCheck className="h-5 w-5" />
                      Authorize & Release Results
                    </Button>
                  )}
                  
                  <Button variant="ghost" className="w-full text-muted-foreground text-xs" onClick={() => setSelectedDrawForView(null)}>
                    Close Certificate
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            {sortedDraws.length > 0 && (
              <CardFooter className="pt-4 border-t bg-muted/20">
                <p className="text-[10px] text-muted-foreground font-medium">
                  Showing {finalDraws.length} of {sortedDraws.length} records
                </p>
              </CardFooter>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export default DrawsPage;


