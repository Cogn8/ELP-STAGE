import React, { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Users, Search, Download, MessageSquare, Send, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { exportToCSV } from "@/lib/utils";

export default function ParticipantsPage() {
  const { tenantId: userTenantId, isSuperAdmin, isTenantServiceAdmin } = useAuth();
  const [isSmsDialogOpen, setIsSmsDialogOpen] = useState(false);
  const [smsMessage, setSmsMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [participants, setParticipants] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const canManageTenants = isSuperAdmin || isTenantServiceAdmin;

  const fetchParticipants = async () => {
    try {
      const url = canManageTenants ? "/participants" : `/participants?tenantId=${userTenantId}`;
      const [pData, cData] = await Promise.all([
        api.get(url),
        api.get(canManageTenants ? "/campaigns" : `/campaigns?tenantId=${userTenantId}`)
      ]);
      setParticipants(Array.isArray(pData) ? pData : []);
      setCampaigns(Array.isArray(cData) ? cData : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userTenantId || canManageTenants) {
      fetchParticipants();
    }
  }, [userTenantId, canManageTenants]);

  const handleSendBulkSms = async () => {
    if (!smsMessage.trim()) {
      toast.error("Please enter a message");
      return;
    }

    setIsSending(true);
    // Simulate sending SMS via backend
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    toast.success(`Bulk SMS sent successfully to ${filteredParticipants.length} participants`);
    setIsSending(false);
    setIsSmsDialogOpen(false);
    setSmsMessage("");
  };

  const filteredParticipants = participants.filter(p => 
    p.phone.includes(search) || p.id.toLowerCase().includes(search.toLowerCase())
  );

  const handleExport = () => {
    if (filteredParticipants.length === 0) {
      toast.error("No participants to export");
      return;
    }
    // Clean data for export
    const exportData = filteredParticipants.map(({ id, phone, joined, entries, status, campaignId }) => ({
      ID: id,
      Phone: phone,
      JoinedDate: joined,
      Entries: entries,
      Status: status,
      Campaign: campaigns.find(c => c.id === campaignId)?.name || campaignId
    }));
    exportToCSV(exportData, `Participants_${new Date().toISOString().split('T')[0]}`);
    toast.success("CSV export started");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-sans">Participants</h1>
          <p className="text-muted-foreground font-sans">View and manage users who have entered your campaigns.</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={isSmsDialogOpen} onOpenChange={setIsSmsDialogOpen}>
            <DialogTrigger
              render={
                <Button variant="outline" className="gap-2 border-blue-200 text-blue-600 hover:bg-blue-50">
                  <MessageSquare className="h-4 w-4" /> Send Bulk SMS
                </Button>
              }
            />
            <DialogContent className="sm:max-w-[425px] font-sans">
              <DialogHeader>
                <DialogTitle>Send Bulk SMS</DialogTitle>
                <DialogDescription>
                  This message will be sent to all {filteredParticipants.length} active participants in your campaigns.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="message">Message</Label>
                  <textarea
                    id="message"
                    className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    placeholder="Enter your message here..."
                    value={smsMessage}
                    onChange={(e) => setSmsMessage(e.target.value)}
                  />
                  <p className="text-[10px] text-slate-400 text-right font-mono">
                    {smsMessage.length} characters | {Math.ceil(smsMessage.length / 160)} segment(s)
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button 
                  onClick={handleSendBulkSms} 
                  className="gap-2 bg-blue-600 hover:bg-blue-700 w-full"
                  disabled={isSending}
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> Send Broadcast
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button variant="outline" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by phone number or ID..." 
            className="pl-9 font-sans" 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card className="border-none shadow-sm font-sans">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Phone Number / ID</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Campaign</TableHead>
                {canManageTenants && <TableHead className="font-bold text-[11px] uppercase tracking-wider">Tenant</TableHead>}
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Joined Date</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Entries</TableHead>
                <TableHead className="font-bold text-[11px] uppercase tracking-wider">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={canManageTenants ? 6 : 5} className="h-24 text-center">Loading participants...</TableCell>
                </TableRow>
              ) : filteredParticipants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={canManageTenants ? 6 : 5} className="h-24 text-center text-muted-foreground">
                    No participants match your search.
                  </TableCell>
                </TableRow>
              ) : filteredParticipants.map(participant => (
                <TableRow key={participant.id} className="hover:bg-slate-50/50 transition-colors">
                  <TableCell>
                    <div className="font-medium text-slate-900">{participant.phone}</div>
                    <div className="text-[10px] text-slate-400 font-mono uppercase">{participant.id}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-semibold text-slate-700">
                      {campaigns.find(c => c.id === participant.campaignId)?.name || "Unknown"}
                    </div>
                  </TableCell>
                  {canManageTenants && <TableCell className="text-xs font-bold text-slate-500 uppercase">{participant.tenantId}</TableCell>}
                  <TableCell className="text-sm text-slate-500">{participant.joined}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono bg-blue-50 text-blue-700 pointer-events-none">
                      {participant.entries}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 capitalize text-xs font-semibold text-emerald-600">
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {participant.status}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
