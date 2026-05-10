import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Megaphone, Users, Trophy, Wallet, ArrowUpRight, ArrowDownRight, CheckCircle2, Clock } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const chartData = [
  { name: 'Mon', entries: 4000 },
  { name: 'Tue', entries: 3000 },
  { name: 'Wed', entries: 2000 },
  { name: 'Thu', entries: 2780 },
  { name: 'Fri', entries: 1890 },
  { name: 'Sat', entries: 2390 },
  { name: 'Sun', entries: 3490 },
];

const StatCard = ({ title, value, icon: Icon, trend, trendValue }: any) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-4 w-4 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
        {trend === 'up' ? (
          <span className="text-emerald-500 flex items-center">
            <ArrowUpRight className="h-3 w-3" /> {trendValue}
          </span>
        ) : (
          <span className="text-rose-500 flex items-center">
            <ArrowDownRight className="h-3 w-3" /> {trendValue}
          </span>
        )}
        {" "}vs last week
      </p>
    </CardContent>
  </Card>
);

export default function DashboardPage() {
  const { isCustomer, user, tenantId, isSuperAdmin, isTenantServiceAdmin } = useAuth();
  const [stats, setStats] = useState({
    activeCampaigns: 0,
    totalEntries: "0",
    pendingDraws: 0,
    payouts: "$0"
  });
  const [recentWinners, setRecentWinners] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const canManageAll = isSuperAdmin || isTenantServiceAdmin;

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const tenantParam = canManageAll ? "" : `?tenantId=${tenantId}`;
        const [campaignsData, drawsData, participantsData, auditData] = await Promise.all([
          api.get(`/campaigns${tenantParam}`),
          api.get(`/draws${tenantParam}`),
          api.get(`/participants${tenantParam}`),
          api.get(`/audit${tenantParam}`)
        ]);

        const campaigns = Array.isArray(campaignsData) ? campaignsData : [];
        const draws = Array.isArray(drawsData) ? drawsData : [];
        const participants = Array.isArray(participantsData) ? participantsData : [];
        const logs = Array.isArray(auditData) ? auditData : [];

        const activeCampaigns = campaigns.filter((c: any) => c.status === "active").length;
        const pendingDraws = draws.filter((d: any) => !d.isApproved).length;
        const approvedDraws = draws.filter((d: any) => d.isApproved);
        
        // Flatten winners from approved draws
        const winners = approvedDraws.flatMap((d: any) => 
          (d.winners || []).map((w: any) => ({
            ...w,
            campaignId: d.campaignId,
            campaignName: campaigns.find((c: any) => c.id === d.campaignId)?.name || "Unknown",
            timestamp: d.timestamp
          }))
        ).sort((a: any, b: any) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());

        setStats({
          activeCampaigns,
          totalEntries: participants.reduce((acc: number, p: any) => acc + (p.entries || 0), 0).toString(),
          pendingDraws,
          payouts: `$${(winners.length * 100).toLocaleString()}` // Mock payout calculation
        });
        setRecentWinners(winners.slice(0, 5));
        setRecentActivities(logs.slice(0, 5));
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [tenantId, canManageAll]);

  if (isCustomer) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome, {user?.displayName}</h1>
          <p className="text-muted-foreground">Track your participation and rewards.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <StatCard title="My Entries" value="24" icon={Megaphone} trend="up" trendValue="+3" />
          <StatCard title="Active Wins" value={recentWinners.length.toString()} icon={Trophy} trend="up" trendValue="New!" />
          <StatCard title="Claimed Rewards" value={`$${recentWinners.length * 50}.00`} icon={Wallet} trend="up" trendValue="+$20" />
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recommended For You</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { name: "Global Cash Raffle", brand: "AirTM", prize: "$10,000", end: "2 days" },
                  { name: "Easter Surprise", brand: "Safaricom", prize: "Data Bundles", end: "5 days" },
                ].map((c, i) => (
                  <div key={i} className="p-4 border rounded-xl hover:border-primary/50 transition-colors bg-card/50 group cursor-pointer">
                    <div className="flex justify-between items-start mb-2">
                      <p className="text-xs font-bold text-muted-foreground uppercase">{c.brand}</p>
                      <Badge variant="outline" className="text-[10px]">{c.end} left</Badge>
                    </div>
                    <h3 className="font-bold text-foreground mb-1 group-hover:text-primary transition-colors">{c.name}</h3>
                    <p className="text-sm text-muted-foreground">Prize: {c.prize}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>My Winning Certificates</CardTitle>
              <CardDescription>Official approved results.</CardDescription>
            </CardHeader>
            <CardContent>
              {recentWinners.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <Trophy className="h-10 w-10 mx-auto text-muted/30 mb-2" />
                  <p>No wins found yet. Keep participating!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentWinners.map((w, i) => (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-lg border bg-primary/5 border-primary/10">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                        <Trophy className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-foreground">{w.campaignName}</p>
                        <p className="text-xs text-muted-foreground">{new Date(w.timestamp || 0).toLocaleDateString()}</p>
                      </div>
                      <Badge className="bg-primary hover:bg-primary/90">Verified</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Enterprise Overview</h1>
        <p className="text-muted-foreground">Real-time statistics across all active campaigns.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Active Campaigns" 
          value={stats.activeCampaigns.toString()} 
          icon={Megaphone} 
          trend="up" 
          trendValue="+2" 
        />
        <StatCard 
          title="Total Entries" 
          value={stats.totalEntries} 
          icon={Users} 
          trend="up" 
          trendValue="+18%" 
        />
        <StatCard 
          title="Pending Draws" 
          value={stats.pendingDraws.toString()} 
          icon={Trophy} 
          trend={stats.pendingDraws > 0 ? "up" : "down"}
          trendValue={stats.pendingDraws > 0 ? "Awaiting Action" : "All Clear"} 
        />
        <StatCard 
          title="Payouts Processed" 
          value={stats.payouts} 
          icon={Wallet} 
          trend="up" 
          trendValue="+12%" 
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Entry Volume</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorEntries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'var(--muted-foreground)', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `${value/1000}k`} tick={{fill: 'var(--muted-foreground)', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px', color: 'var(--foreground)' }}
                  itemStyle={{ color: 'var(--primary)' }}
                />
                <Area type="monotone" dataKey="entries" stroke="var(--primary)" fillOpacity={1} fill="url(#colorEntries)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="col-span-3 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Recent Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {recentActivities.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-4 text-center">
                    No recent activities.
                  </div>
                ) : (
                  recentActivities.map((activity, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold shrink-0 text-primary">
                        {activity.user.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 space-y-1 min-w-0">
                        <p className="text-sm font-medium leading-none truncate">{activity.user}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {activity.action.replace(/_/g, ' ')}: {activity.resource}
                        </p>
                      </div>
                      <div className="text-[10px] text-muted-foreground shrink-0">
                        {new Date(activity.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Approved Winners
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentWinners.length === 0 ? (
                <div className="text-xs text-muted-foreground py-4 text-center">
                  No approved winners yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {recentWinners.map((w, i) => (
                    <div key={i} className="flex items-center justify-between border-b border-border/50 pb-2 last:border-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">{w.phoneNumber}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{w.campaignName}</p>
                      </div>
                      <Badge variant="outline" className="text-[9px] h-4 bg-primary/5 text-primary border-primary/20">Official</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
