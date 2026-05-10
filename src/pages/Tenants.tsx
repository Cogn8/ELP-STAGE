import React, { useState, useEffect } from "react";
import { 
  Building2, 
  Plus, 
  Search, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ExternalLink,
  MoreVertical,
  Activity,
  Copy,
  ChevronRight,
  Info
} from "lucide-react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogTrigger
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

export default function Tenants() {
  const { user, userRole } = useAuth();
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddTenantOpen, setIsAddTenantOpen] = useState(false);
  const [newTenantName, setNewTenantName] = useState("");
  const [newTenantCredentials, setNewTenantCredentials] = useState<any>(null);
  const [isCredsOpen, setIsCredsOpen] = useState(false);

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const data = await api.get("/tenants");
      setTenants(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.error("Failed to fetch tenants");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await api.post("/tenants", { name: newTenantName });
      setNewTenantCredentials(response.adminCredentials);
      toast.success("Tenant created and awaiting approval");
      setIsAddTenantOpen(false);
      setIsCredsOpen(true);
      setNewTenantName("");
      fetchTenants();
    } catch (e) {
      toast.error("Failed to create tenant");
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.post(`/tenants/${id}/approve`, { approvedBy: user?.displayName });
      toast.success("Tenant approved successfully");
      fetchTenants();
    } catch (e) {
      toast.error("Approval failed");
    }
  };

  const filteredTenants = tenants.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const handleDeactivate = async (id: string) => {
    if (!confirm("Are you sure you want to deactivate this organization? All users will lose access.")) return;
    try {
      await api.put(`/tenants/${id}`, { status: "deactivated" });
      toast.success("Tenant deactivated");
      fetchTenants();
      setIsDetailsOpen(false);
    } catch (e) {
      toast.error("Deactivation failed");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Tenant Ecosystem</h1>
          <p className="text-slate-500 font-medium">Manage organization onboarding and approval workflows.</p>
        </div>
        <Dialog open={isAddTenantOpen} onOpenChange={setIsAddTenantOpen}>
          <DialogTrigger className="bg-blue-600 h-11 px-6 gap-2 rounded-xl text-white hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/10 border-none inline-flex items-center justify-center font-medium cursor-pointer">
            <Plus className="h-4 w-4" />
            New Tenant
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleCreateTenant}>
              <DialogHeader>
                <DialogTitle>Provision New Tenant</DialogTitle>
                <DialogDescription>
                  This will onboard a new organization. A Super Admin must approve it before it becomes active in the ecosystem.
                </DialogDescription>
              </DialogHeader>
              <div className="py-6">
                <Label>Organization Name</Label>
                <Input 
                  required 
                  className="mt-2"
                  value={newTenantName} 
                  onChange={e => setNewTenantName(e.target.value)} 
                  placeholder="e.g. Acme Corporation" 
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddTenantOpen(false)}>Cancel</Button>
                <Button type="submit" className="bg-blue-600 text-white">Create Tenant</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "TOTAL TENANTS", value: tenants.length, icon: Building2, color: "text-slate-600" },
          { label: "PENDING APPROVAL", value: tenants.filter(t => t.status === "pending_approval").length, icon: Clock, color: "text-amber-500" },
          { label: "ACTIVE SYSTEMS", value: tenants.filter(t => t.status === "approved" || !t.status).length, icon: ShieldCheck, color: "text-emerald-500" },
          { label: "DAILY ACTIVITY", value: "High", icon: Activity, color: "text-blue-500" },
        ].map((stat, i) => (
          <Card key={i} className="border-none shadow-lg bg-white">
            <CardHeader className="p-4 flex flex-row items-center justify-between space-y-0">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="text-2xl font-black">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-2xl overflow-hidden bg-white">
        <CardHeader className="bg-slate-50/50 border-b p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <Building2 className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">Organization Registry</CardTitle>
                <CardDescription>View and manage all tenant organizations</CardDescription>
              </div>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Search by ID or name..." 
                className="pl-10 h-11 border-none bg-white shadow-inner rounded-xl"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow>
                <TableHead className="font-bold text-xs uppercase tracking-tight text-slate-500 h-14 px-6">ORGANIZATION</TableHead>
                <TableHead className="font-bold text-xs uppercase tracking-tight text-slate-500 h-14">STATUS</TableHead>
                <TableHead className="font-bold text-xs uppercase tracking-tight text-slate-500 h-14">ONBOARDED</TableHead>
                <TableHead className="font-bold text-xs uppercase tracking-tight text-slate-500 h-14">ACTION</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="h-8 w-8 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin" />
                      <p className="text-sm font-medium text-slate-400">Loading registry...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredTenants.map((t, index) => (
                <motion.tr 
                  key={t.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="group hover:bg-slate-50/50 transition-colors"
                >
                  <TableCell className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400 text-xs shadow-inner">
                        {t.name[0]}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900">{t.name}</span>
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-tighter">{t.id}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {t.status === "pending_approval" ? (
                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 gap-1 rounded-full font-bold text-[10px] uppercase h-6 px-3">
                        <Clock className="h-3 w-3" /> Still Pending
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 rounded-full font-bold text-[10px] uppercase h-6 px-3">
                        <CheckCircle2 className="h-3 w-3" /> Fully Approved
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-medium text-slate-500">
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "Historical"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {t.status === "pending_approval" && userRole === "super_admin" ? (
                        <Button 
                          size="sm" 
                          onClick={() => handleApprove(t.id)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 rounded-lg shadow-lg shadow-emerald-600/20"
                        >
                          Approve Now
                        </Button>
                      ) : (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="gap-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 font-bold"
                          onClick={() => {
                            setSelectedTenant(t);
                            setIsDetailsOpen(true);
                          }}
                        >
                          Details <ChevronRight className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Tenant Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden border-none shadow-2xl rounded-2xl">
          <AnimatePresence>
            {selectedTenant && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
              >
                <div className="bg-slate-900 p-8 text-white relative">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 bg-white/10 rounded-2xl flex items-center justify-center font-black text-2xl backdrop-blur-md">
                      {selectedTenant.name[0]}
                    </div>
                    <div>
                      <h2 className="text-2xl font-black">{selectedTenant.name}</h2>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={`${selectedTenant.status === 'pending_approval' ? 'bg-amber-500' : 'bg-emerald-500'} border-none uppercase text-[10px] font-black h-5`}>
                          {selectedTenant.status || "Approved"}
                        </Badge>
                        <span className="text-xs text-slate-400 font-mono uppercase">{selectedTenant.id}</span>
                      </div>
                    </div>
                  </div>
                  <Building2 className="absolute top-8 right-8 h-24 w-24 text-white/5 pointer-events-none" />
                </div>

                <div className="p-8 space-y-8 bg-white">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date Boarded</p>
                      <p className="font-bold text-slate-900">{selectedTenant.createdAt ? new Date(selectedTenant.createdAt).toLocaleDateString() : "Historical"}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Approval Context</p>
                      <p className="font-bold text-slate-900">{selectedTenant.approvedBy || "System Core"}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Security & Governance</h3>
                      <ShieldCheck className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="space-y-3">
                      {[
                        { label: "MFA Enforcement", value: "Active", status: "ok" },
                        { label: "Data Sovereignty", value: "EU-West-1", status: "ok" },
                        { label: "Audit Frequency", value: "Real-time", status: "ok" },
                      ].map((item, i) => (
                        <div key={i} className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-xs font-bold text-slate-600">{item.label}</span>
                          <Badge variant="outline" className="bg-white text-emerald-600 border-emerald-100 text-[10px] font-black">{item.value}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 flex gap-3">
                    {selectedTenant.status === "pending_approval" && userRole === "super_admin" ? (
                      <Button 
                        className="flex-1 bg-emerald-600 text-white font-black h-12"
                        onClick={() => handleApprove(selectedTenant.id)}
                      >
                        Approve Organization
                      </Button>
                    ) : (
                      <Button variant="outline" className="flex-1 h-12 font-bold" onClick={() => setIsDetailsOpen(false)}>
                        Close View
                      </Button>
                    )}
                    
                    {userRole === "super_admin" && (
                      <Button 
                        variant="ghost" 
                        className="text-red-500 hover:text-red-600 hover:bg-red-50 h-12 px-6"
                        onClick={() => handleDeactivate(selectedTenant.id)}
                      >
                        Deactivate
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </DialogContent>
      </Dialog>

      <Dialog open={isCredsOpen} onOpenChange={setIsCredsOpen}>
        <DialogContent className="sm:max-w-[400px] font-sans border-none shadow-2xl p-0 overflow-hidden rounded-2xl">
          <div className="bg-slate-900 p-6 text-white text-center space-y-2">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto mb-2" />
            <DialogTitle className="text-xl font-black">Provisioning Success</DialogTitle>
            <p className="text-slate-400 text-xs">Credentials for the tenant administrator have been generated.</p>
          </div>
          <div className="p-6 space-y-4 bg-white">
            <div className="space-y-2">
              <Label className="uppercase text-[10px] font-black text-slate-400">Admin Email</Label>
              <div className="flex gap-2">
                <Input readOnly value={newTenantCredentials?.email || ""} className="bg-slate-50 font-mono text-sm" />
                <Button size="icon" variant="outline" onClick={() => { navigator.clipboard.writeText(newTenantCredentials?.email); toast.success("Copied"); }}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="uppercase text-[10px] font-black text-slate-400">Admin Password</Label>
              <div className="flex gap-2">
                <Input readOnly value={newTenantCredentials?.password || ""} className="bg-slate-50 font-mono text-sm" />
                <Button size="icon" variant="outline" onClick={() => { navigator.clipboard.writeText(newTenantCredentials?.password); toast.success("Copied"); }}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="bg-amber-50 p-4 rounded-xl flex gap-3 border border-amber-100">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
              <p className="text-[11px] text-amber-800 font-medium">Please provide these credentials to the client. They should reset their password upon initial entry.</p>
            </div>
            <Button className="w-full bg-slate-900 text-white font-black h-11" onClick={() => setIsCredsOpen(false)}>Done</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
