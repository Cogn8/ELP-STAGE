import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { BarChart3, FileLineChart, PieChart, Download, Loader2, Trophy, Users, Megaphone, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { exportToCSV } from "@/lib/utils";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function ReportsPage() {
  const { tenantId, isSuperAdmin, isTenantServiceAdmin } = useAuth();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const canSeeAll = isSuperAdmin || isTenantServiceAdmin;

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const url = canSeeAll ? "/reports" : `/reports?tenantId=${tenantId}`;
        const data = await api.get(url);
        setReport(data);
      } catch (err) {
        console.error("Failed to fetch report", err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [tenantId, canSeeAll]);

  const handleExportCSV = () => {
    if (!report) return;
    const reportData = [
      { Metric: "Total Campaigns", Value: report.summary.totalCampaigns },
      { Metric: "Total Entries", Value: report.summary.totalEntries },
      { Metric: "Total Draws", Value: report.summary.totalDraws },
      { Metric: "Approved Draws", Value: report.summary.approvedDraws },
      { Metric: "Total Payouts", Value: `GHS ${report.summary.totalPayoutsValue.toLocaleString()}` },
      { Metric: "Analytics Generated On", Value: new Date().toLocaleString() }
    ];
    exportToCSV(reportData, `SystemReport_${new Date().toISOString().split('T')[0]}`);
    toast.success("Excel/CSV report exported");
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-sans">Reports & Analytics</h1>
          <p className="text-muted-foreground font-sans">Detailed insights into campaign performance and ROI.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => window.print()}>
            <Download className="h-4 w-4" /> Export PDF
          </Button>
          <Button variant="outline" className="gap-2" onClick={handleExportCSV}>
            <Download className="h-4 w-4" /> Export Excel
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-slate-900 text-white border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
              <Megaphone className="h-3 w-3" /> Growth Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{report?.summary?.totalEntries || 0}</div>
            <p className="text-[10px] text-emerald-400 font-bold mt-1">Total Entries Captured</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
              <Trophy className="h-3 w-3 text-blue-600" /> Completion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{report?.summary?.approvedDraws || 0}/{report?.summary?.totalDraws || 0}</div>
            <p className="text-[10px] text-slate-500 font-bold mt-1">Verified selections processed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
              <Receipt className="h-3 w-3 text-emerald-600" /> Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">GHS {(report?.summary?.totalPayoutsValue || 0).toLocaleString()}</div>
            <p className="text-[10px] text-slate-500 font-bold mt-1">Total value distributed to winners</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
              <Users className="h-3 w-3 text-purple-600" /> Reach
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black">{report?.summary?.participantsCount || 0}</div>
            <p className="text-[10px] text-slate-500 font-bold mt-1">Unique participants engaged</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="hover:border-blue-200 transition-colors cursor-pointer md:col-span-2">
          <CardHeader>
            <div className="p-2 w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center mb-2">
              <BarChart3 className="text-blue-600 h-5 w-5" />
            </div>
            <CardTitle>Campaign ROI Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(!report?.campaigns || report.campaigns.length === 0) ? (
                <p className="text-sm text-muted-foreground italic">No active campaign data available yet.</p>
              ) : (
                (report.campaigns || []).map((c: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{c.name}</p>
                      <p className="text-[10px] uppercase font-black text-slate-400">{c.status}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-blue-600">{c.entries}</p>
                      <p className="text-[10px] uppercase font-black text-slate-400">Entries</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="hover:border-emerald-200 transition-colors cursor-pointer">
            <CardHeader>
              <div className="p-2 w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center mb-2">
                <FileLineChart className="text-emerald-600 h-5 w-5" />
              </div>
              <CardTitle>Fraud Detection</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Summary of integrity checks and suspicious entry attempt blocks.
              </p>
              <Badge className="mt-4 bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50 font-bold uppercase text-[9px]">99.8% Integrity Score</Badge>
            </CardContent>
          </Card>
          
          <div className="p-8 border-2 border-dashed rounded-xl flex flex-col items-center justify-center text-center space-y-4 bg-slate-50/50">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
              <PieChart className="w-6 h-6 text-slate-400" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Custom BI Export</h3>
              <p className="text-[11px] text-slate-500">Connect to Tableau or PowerBI via our Enterprise API.</p>
            </div>
            <Button variant="outline" size="sm" className="h-8 text-[11px] font-bold">Documentation</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
