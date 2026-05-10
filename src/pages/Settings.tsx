import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Loader2, ShieldCheck, Palette, Bell, Info } from "lucide-react";

export default function SettingsPage() {
  const { tenantId } = useAuth();
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await api.get(`/settings/${tenantId}`);
        setSettings(data);
      } catch (err) {
        toast.error("Failed to load settings");
      } finally {
        setLoading(false);
      }
    };
    if (tenantId) fetchSettings();
  }, [tenantId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/settings/${tenantId}`, settings);
      toast.success("Settings updated successfully");
    } catch (err) {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-sans">Settings</h1>
          <p className="text-muted-foreground font-sans">Manage your tenant profile and system configurations.</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 min-w-[120px]">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save All Changes"}
        </Button>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-4 max-w-[600px] bg-slate-100/50 p-1 rounded-xl">
          <TabsTrigger value="general" className="rounded-lg gap-2"><Info className="h-4 w-4" /> General</TabsTrigger>
          <TabsTrigger value="branding" className="rounded-lg gap-2"><Palette className="h-4 w-4" /> Branding</TabsTrigger>
          <TabsTrigger value="security" className="rounded-lg gap-2"><ShieldCheck className="h-4 w-4" /> Security</TabsTrigger>
          <TabsTrigger value="notifications" className="rounded-lg gap-2"><Bell className="h-4 w-4" /> Alerts</TabsTrigger>
        </TabsList>
        
        <TabsContent value="general" className="mt-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Organization Profile</CardTitle>
              <CardDescription>Public information about your organization.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="org-name">Organization Name</Label>
                <Input 
                  id="org-name" 
                  value={settings?.orgName || ""} 
                  onChange={e => setSettings({ ...settings, orgName: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="org-email">Support Email</Label>
                <Input 
                  id="org-email" 
                  value={settings?.orgEmail || ""} 
                  onChange={e => setSettings({ ...settings, orgEmail: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="branding" className="mt-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Visual Identity</CardTitle>
              <CardDescription>Customize the look and feel of your promotional pages.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-8 p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                <div className="w-20 h-20 rounded-xl bg-white shadow-sm flex items-center justify-center text-xs font-bold text-slate-400">
                  Logo
                </div>
                <div>
                  <Button variant="outline" className="mb-2">Upload New Logo</Button>
                  <p className="text-[10px] text-slate-400">Recommended: 400x400px PNG or SVG</p>
                </div>
              </div>
              <Separator />
              <div className="grid gap-4 max-w-[300px]">
                <div className="space-y-2">
                  <Label>Primary Brand Color</Label>
                  <div className="flex gap-2">
                    <Input 
                      type="color" 
                      value={settings?.brandColor || "#2563eb"} 
                      onChange={e => setSettings({ ...settings, brandColor: e.target.value })}
                      className="w-12 h-10 p-1 rounded-lg" 
                    />
                    <Input 
                      value={settings?.brandColor || "#2563eb"} 
                      onChange={e => setSettings({ ...settings, brandColor: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Security & Compliance</CardTitle>
              <CardDescription>Configure access controls and regional compliance.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-xl border bg-slate-50/50">
                <div className="space-y-1">
                  <Label className="text-base">Multi-Factor Authentication</Label>
                  <p className="text-xs text-muted-foreground">Require MFA for all staff accounts with administrative access.</p>
                </div>
                <Switch 
                  checked={settings?.mfaEnabled || false} 
                  onCheckedChange={checked => setSettings({ ...settings, mfaEnabled: checked })}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between p-4 rounded-xl border bg-slate-50/50">
                <div className="space-y-1">
                  <Label className="text-base">Regulatory Reporting</Label>
                  <p className="text-xs text-muted-foreground">Automatically transmit draw certificates to the National Lottery Authority (NLA).</p>
                </div>
                <Switch 
                  checked={settings?.regulatoryReporting || false} 
                  onCheckedChange={checked => setSettings({ ...settings, regulatoryReporting: checked })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
