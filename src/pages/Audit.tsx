import React, { useState, useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, Search, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { exportToCSV } from "@/lib/utils";

export default function AuditPage() {
  const { tenantId: userTenantId, isSuperAdmin, isTenantServiceAdmin } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const canManageTenants = isSuperAdmin || isTenantServiceAdmin;

  const fetchLogs = async () => {
    try {
      const url = canManageTenants ? "/audit" : `/audit?tenantId=${userTenantId}`;
      const data = await api.get(url);
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userTenantId || canManageTenants) fetchLogs();
  }, [userTenantId, canManageTenants]);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.user.toLowerCase().includes(search.toLowerCase()) || 
      log.resource.toLowerCase().includes(search.toLowerCase());
    const matchesAction = actionFilter === "all" || log.action === actionFilter;
    const matchesStatus = statusFilter === "all" || log.status === statusFilter;
    return matchesSearch && matchesAction && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status?.toUpperCase()) {
      case "SUCCESS": return <Badge className="bg-emerald-500 rounded-full text-[10px] h-5">Success</Badge>;
      case "FAILURE": return <Badge variant="destructive" className="rounded-full text-[10px] h-5">Failure</Badge>;
      case "WARNING": return <Badge className="bg-amber-500 rounded-full text-[10px] h-5">Warning</Badge>;
      default: return <Badge variant="outline" className="rounded-full text-[10px] h-5">{status}</Badge>;
    }
  };

  const actionTypes = Array.from(new Set(logs.map(l => l.action as string))).sort();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-sans">Audit Logs</h1>
          <p className="text-muted-foreground font-sans">Real-time tracking of all administrative actions and security events.</p>
        </div>
        <Button variant="outline" className="gap-2 font-sans" onClick={() => exportToCSV(filteredLogs, "AuditLogs")}>
          <Download className="h-4 w-4" /> Export logs
        </Button>
      </div>

      <div className="flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by user or resource..." 
            className="pl-9 font-sans" 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-[180px] font-sans">
              <SelectValue placeholder="Action Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              {actionTypes.map(at => (
                <SelectItem key={at} value={at}>{(at as string).replace(/_/g, ' ')}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] font-sans">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="SUCCESS">Success</SelectItem>
              <SelectItem value="FAILURE">Failure</SelectItem>
              <SelectItem value="WARNING">Warning</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="border-none shadow-sm font-sans">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/10">
              <TableRow>
                <TableHead className="w-[180px] font-bold text-[10px] uppercase tracking-widest">Timestamp</TableHead>
                <TableHead className="font-bold text-[10px] uppercase tracking-widest">User</TableHead>
                <TableHead className="font-bold text-[10px] uppercase tracking-widest">Action</TableHead>
                <TableHead className="font-bold text-[10px] uppercase tracking-widest">Resource</TableHead>
                {canManageTenants && <TableHead className="font-bold text-[10px] uppercase tracking-widest">Tenant</TableHead>}
                <TableHead className="font-bold text-[10px] uppercase tracking-widest text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={canManageTenants ? 6 : 5} className="h-24 text-center">Loading audit logs...</TableCell>
                </TableRow>
              ) : filteredLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={canManageTenants ? 6 : 5} className="h-24 text-center text-muted-foreground uppercase text-xs font-bold py-12">
                    No matching logs found in the security registry.
                  </TableCell>
                </TableRow>
              ) : filteredLogs.map((log) => (
                <TableRow key={log.id} className="hover:bg-slate-50/50 transition-colors">
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {new Date(log.time).toLocaleString()}
                  </TableCell>
                  <TableCell className="font-black text-xs text-slate-900">{log.user}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[9px] uppercase font-bold tracking-tighter bg-slate-50">
                      {(log.action as string).replace(/_/g, ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-slate-500 font-medium">
                    {log.resource}
                  </TableCell>
                  {canManageTenants && <TableCell className="text-[10px] font-black pointer-events-none uppercase text-blue-600">{log.tenantId}</TableCell>}
                  <TableCell className="text-right">
                    {getStatusBadge(log.status)}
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
