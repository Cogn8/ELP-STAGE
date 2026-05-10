import React, { useState, useEffect } from "react";
import { 
  User, 
  Mail, 
  Shield, 
  Clock, 
  Settings, 
  Bell, 
  Globe, 
  Moon, 
  Sun, 
  CheckCircle2, 
  History,
  Activity,
  UserCircle,
  Save,
  Check
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import api from "@/lib/api";
import { format } from "date-fns";

export default function ProfilePage() {
  const { user, updateUser, userRole } = useAuth();
  const [activeTab, setActiveTab] = useState("account");
  const [isSaving, setIsSaving] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // Form states
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [preferences, setPreferences] = useState(user?.preferences || {
    theme: "light",
    notifications: true,
    language: "en"
  });

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setEmail(user.email);
      if (user.preferences) {
        setPreferences(user.preferences);
      }
    }
  }, [user]);

  useEffect(() => {
    if (activeTab === "activity") {
      fetchActivity();
    }
  }, [activeTab]);

  const fetchActivity = async () => {
    if (!user) return;
    setIsLoadingLogs(true);
    try {
      const response = await api.get("/audit", {
        params: { userName: user.displayName, limit: 20 }
      });
      setLogs(response);
    } catch (error) {
      console.error("Failed to fetch activity:", error);
      toast.error("Failed to load activity history");
    } finally {
      setIsLoadingLogs(false);
    }
  };

  const handleSaveAccount = async () => {
    setIsSaving(true);
    try {
      await updateUser({ displayName, email });
      toast.success("Account settings updated successfully");
    } catch (error) {
      toast.error("Failed to update account settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    setIsSaving(true);
    try {
      await updateUser({ preferences });
      toast.success("Preferences saved");
    } catch (error) {
      toast.error("Failed to save preferences");
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">User Profile</h1>
        <p className="text-muted-foreground">Manage your account settings and preferences.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Brief Info */}
        <Card className="lg:col-span-1 h-fit">
          <CardHeader className="flex flex-col items-center space-y-4">
            <Avatar className="h-24 w-24">
              <AvatarImage src={user.avatarUrl} />
              <AvatarFallback className="text-2xl">{user.displayName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="text-center space-y-1">
              <CardTitle className="text-xl">{user.displayName}</CardTitle>
              <CardDescription>{user.email}</CardDescription>
              <div className="pt-2 flex justify-center gap-2">
                <Badge variant="secondary" className="capitalize">
                  {user.role.replace("_", " ")}
                </Badge>
                <Badge variant="outline">
                  {user.tenantId === "global" ? "Global System" : `Tenant: ${user.tenantId}`}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-4 border-t">
            <div className="flex items-center gap-3 text-sm">
              <Shield className="w-4 h-4 text-blue-500" />
              <span className="font-medium">Security Status:</span>
              <span className="text-green-600 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Secure
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Clock className="w-4 h-4 text-slate-500" />
              <span className="font-medium">Last Login:</span>
              <span className="text-slate-600">Today, 09:45 AM</span>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Content Tabs */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="account" className="w-full" onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="account" className="gap-2">
                <UserCircle className="w-4 h-4" /> Account
              </TabsTrigger>
              <TabsTrigger value="preferences" className="gap-2">
                <Settings className="w-4 h-4" /> Preferences
              </TabsTrigger>
              <TabsTrigger value="activity" className="gap-2">
                <History className="w-4 h-4" /> Activity
              </TabsTrigger>
            </TabsList>

            <TabsContent value="account">
              <Card>
                <CardHeader>
                  <CardTitle>Account Information</CardTitle>
                  <CardDescription>Update your personal details and contact information.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Display Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input 
                        id="name" 
                        placeholder="John Doe" 
                        value={displayName} 
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="pl-10" 
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input 
                        id="email" 
                        type="email" 
                        placeholder="john@example.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10" 
                      />
                    </div>
                  </div>
                  <div className="pt-4 border-t space-y-4">
                    <h3 className="font-medium text-sm">Security</h3>
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">Password</p>
                        <p className="text-xs text-muted-foreground">Recommend updating every 90 days.</p>
                      </div>
                      <Button variant="outline" size="sm">Change Password</Button>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="bg-muted/30 border-t rounded-b-lg">
                  <Button 
                    className="ml-auto gap-2" 
                    onClick={handleSaveAccount}
                    disabled={isSaving}
                  >
                    {isSaving ? <Activity className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="preferences">
              <Card>
                <CardHeader>
                  <CardTitle>System Preferences</CardTitle>
                  <CardDescription>Customize your application experience.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-primary/10">
                        {preferences.theme === "dark" ? <Moon className="w-4 h-4 text-primary" /> : <Sun className="w-4 h-4 text-primary" />}
                      </div>
                      <div className="space-y-0.5">
                        <Label>Appearance</Label>
                        <p className="text-xs text-muted-foreground">Choose your preferred visual theme.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant={preferences.theme === "light" ? "default" : "outline"} 
                        size="sm"
                        onClick={() => setPreferences({ ...preferences, theme: "light" })}
                      >
                        Light
                      </Button>
                      <Button 
                        variant={preferences.theme === "dark" ? "default" : "outline"} 
                        size="sm"
                        onClick={() => setPreferences({ ...preferences, theme: "dark" })}
                      >
                        Dark
                      </Button>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-primary/10">
                        <Bell className="w-4 h-4 text-primary" />
                      </div>
                      <div className="space-y-0.5">
                        <Label>Push Notifications</Label>
                        <p className="text-xs text-muted-foreground">Receive alerts for important draw results.</p>
                      </div>
                    </div>
                    <Switch 
                      checked={preferences.notifications} 
                      onCheckedChange={(val) => setPreferences({ ...preferences, notifications: val })} 
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-primary/10">
                        <Globe className="w-4 h-4 text-primary" />
                      </div>
                      <div className="space-y-0.5">
                        <Label>Language</Label>
                        <p className="text-xs text-muted-foreground">Preferred language for international users.</p>
                      </div>
                    </div>
                    <select 
                      className="text-sm border rounded p-1"
                      value={preferences.language}
                      onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                    >
                      <option value="en">English (US)</option>
                      <option value="fr">French</option>
                      <option value="es">Spanish</option>
                    </select>
                  </div>
                </CardContent>
                <CardFooter className="bg-muted/30 border-t rounded-b-lg">
                  <Button 
                    className="ml-auto gap-2" 
                    onClick={handleSavePreferences}
                    disabled={isSaving}
                  >
                    {isSaving ? <Activity className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Save Preferences
                  </Button>
                </CardFooter>
              </Card>
            </TabsContent>

            <TabsContent value="activity">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Activity History</CardTitle>
                    <CardDescription>Your recent actions within the system.</CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" onClick={fetchActivity} disabled={isLoadingLogs}>
                    <Activity className={cn("w-4 h-4 mr-2", isLoadingLogs && "animate-spin")} />
                    Refresh
                  </Button>
                </CardHeader>
                <CardContent>
                  {isLoadingLogs ? (
                    <div className="space-y-4">
                      {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="h-16 w-full bg-muted animate-pulse rounded" />
                      ))}
                    </div>
                  ) : logs.length > 0 ? (
                    <div className="space-y-4">
                      {logs.map((log) => (
                        <div key={log.id} className="flex items-start gap-4 p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                          <div className="p-2 rounded-full bg-background border shadow-sm mt-1">
                            {log.action.includes("CREATE") ? <CheckCircle2 className="w-4 h-4 text-primary" /> : <Activity className="w-4 h-4 text-primary" />}
                          </div>
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-semibold">{log.action.replace("_", " ")}</p>
                              <span className="text-xs text-muted-foreground">{format(new Date(log.time), "MMM d, h:mm a")}</span>
                            </div>
                            <p className="text-xs text-slate-600">Action on <span className="font-medium underline decoration-blue-200">{log.resource}</span></p>
                            {log.status === "FAILURE" && <Badge variant="destructive" className="text-[10px] py-0">Failed</Badge>}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 space-y-3">
                      <History className="w-12 h-12 text-slate-300 mx-auto" />
                      <p className="text-slate-500">No recent activity found.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
