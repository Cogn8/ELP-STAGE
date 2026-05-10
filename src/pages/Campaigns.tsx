import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  Download,
  Users, 
  MoreVertical, 
  ArrowRight, 
  ArrowLeft, 
  Trophy, 
  Settings2, 
  Info,
  CheckCircle2,
  Trash2,
  ShieldCheck,
  Zap,
  Upload,
  FileText,
  Copy,
  Edit2,
  Eye,
  Save,
  LayoutTemplate,
  Wallet,
  CreditCard
} from "lucide-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { exportToCSV } from "@/lib/utils";

interface Prize {
  id: string;
  name: string;
  quantity: number;
  value: string;
}

import { PermissionGate } from "@/components/PermissionGate";

export default function CampaignsPage() {
  const { tenantId: userTenantId, isSuperAdmin, isTenantServiceAdmin, isAdmin } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  
  // Computed permission for tenant management
  const canManageTenants = isSuperAdmin || isTenantServiceAdmin;
  const [localCampaigns, setLocalCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingCampaign, setViewingCampaign] = useState<any | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [isTemplatesDialogOpen, setIsTemplatesDialogOpen] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [isSetupDialogOpen, setIsSetupDialogOpen] = useState(false);
  const [setupCampaign, setSetupCampaign] = useState<any | null>(null);
  const [setupConfig, setSetupConfig] = useState({
    walletAddress: "",
    paymentProvider: "direct_pay",
    isPaymentEnabled: false,
    currency: "GHS",
    serviceFee: 0,
    chargeType: "flat" as "flat" | "percentage"
  });

  const [newTenantCredentials, setNewTenantCredentials] = useState<{email: string, password: string} | null>(null);
  const [isCredentialsDialogOpen, setIsCredentialsDialogOpen] = useState(false);

  const handleOpenSetup = (campaign: any) => {
    setSetupCampaign(campaign);
    setSetupConfig({
      walletAddress: campaign.walletAddress || "",
      paymentProvider: campaign.paymentProvider || "direct_pay",
      isPaymentEnabled: campaign.isPaymentEnabled || false,
      currency: campaign.currency || "GHS",
      serviceFee: campaign.serviceFee || 0,
      chargeType: campaign.chargeType || "flat"
    });
    setIsSetupDialogOpen(true);
  };

  const handleSaveSetup = async () => {
    if (!setupCampaign) return;
    setIsSaving(true);
    try {
      const updatedData = { ...setupCampaign, ...setupConfig };
      await api.put(`/campaigns/${setupCampaign.id}`, updatedData);
      setCampaigns(prev => prev.map(c => c.id === setupCampaign.id ? updatedData : c));
      toast.success("Wallet configuration updated successfully");
      setIsSetupDialogOpen(false);
    } catch (e) {
      toast.error("Failed to update wallet configuration");
    } finally {
      setIsSaving(false);
    }
  };

  const handleView = (campaign: any) => {
    setViewingCampaign(campaign);
    setIsViewDialogOpen(true);
  };

  const fetchTemplates = async () => {
    try {
      const url = userTenantId ? `/templates?tenantId=${userTenantId}` : "/templates";
      const data = await api.get(url);
      setTemplates(Array.isArray(data) ? data : []);
    } catch (error) {
      console.warn("Failed to fetch templates");
    }
  };

  const fetchTenants = async () => {
    try {
      const data = await api.get("/tenants");
      setTenants(Array.isArray(data) ? data : []);
    } catch (error) {
      console.warn("Failed to fetch tenants");
    }
  };

  const handleSaveAsTemplate = async (campaign: any) => {
    try {
      setIsSavingTemplate(true);
      const { id, createdAt, updatedAt, status, tenantId: _, ...templateData } = campaign;
      const template = {
        ...templateData,
        name: `${campaign.name} Template`,
        tenantId: userTenantId,
        createdBy: "Admin"
      };
      const newTemplate = await api.post("/templates", template);
      setTemplates(prev => [...prev, newTemplate]);
      toast.success("Campaign configuration saved as template!");
    } catch (e) {
      toast.error("Failed to save template");
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const useTemplate = (template: any) => {
    const { id, createdAt, tenantId: _, ...rest } = template;
    setFormData({
      ...rest,
      activateOn: "",
      completeOn: "",
      name: `New ${rest.name.replace(" Template", "")}`
    });
    setIsTemplatesDialogOpen(false);
    setIsDialogOpen(true);
    setCurrentStep(1);
    toast.info(`Loaded configuration from "${template.name}"`);
  };

  const deleteTemplate = async (id: string) => {
    try {
      await api.delete(`/templates/${id}`);
      setTemplates(prev => prev.filter(t => t.id !== id));
      toast.success("Template deleted");
    } catch (e) {
      toast.error("Failed to delete template");
    }
  };

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    tenantId: userTenantId || "",
    newTenantName: "",
    description: "",
    type: "random_draw",
    subType: "standard", // New field
    predictionOptions: [] as string[], // New field
    activateOn: "",
    completeOn: "",
    probability: 10,
    votingPrice: 0,
    prizes: [] as Prize[],
    rules: {
      requireEmail: true,
      requirePhone: true,
      maxEntriesPerUser: 1,
      channels: ["web"] as string[],
      channelConfig: {
        web: { url: "" },
        sms: { phone: "" },
        ussd: { code: "" },
        whatsapp: { phone: "" },
      }
    }
  });

  const fetchCampaigns = async () => {
    // If super admin or service admin and no filter, we reach for all
    try {
      const url = canManageTenants ? "/campaigns" : `/campaigns?tenantId=${userTenantId}`;
      const data = await api.get(url);
      const serverData = Array.isArray(data) ? data : [];
      // Combine and deduplicate by ID, preferring server data
      const idSet = new Set(serverData.map(c => c.id));
      const uniqueLocal = localCampaigns.filter(c => !idSet.has(c.id));
      setCampaigns([...serverData, ...uniqueLocal]);
    } catch (error) {
      console.warn("API fetch failed, using mock data for demo purposes", error);
      // Fallback mock data
      const mockCampaigns = [
        {
          id: "c_001",
          name: "Global Cash Raffle",
          description: "Our biggest annual cash giveaway.",
          type: "random_draw",
          status: "active",
          activateOn: "2026-05-01T00:00",
          completeOn: "2026-06-01T00:00",
          tenantId: "tenant_001"
        },
        {
          id: "c_002",
          name: "Summer Surprise",
          description: "Weekly instant prizes.",
          type: "instant_win",
          status: "scheduled",
          activateOn: "2026-07-01T00:00",
          completeOn: "2026-08-01T00:00",
          tenantId: "tenant_001"
        }
      ];
      setCampaigns([...mockCampaigns, ...localCampaigns]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canManageTenants) fetchTenants();
    
    if (userTenantId || canManageTenants) {
      fetchCampaigns();
      fetchTemplates();
    }
  }, [userTenantId, canManageTenants]);

  // Periodic status update logic
  useEffect(() => {
    if (campaigns.length === 0) return;

    const interval = setInterval(() => {
      const now = new Date();
      let hasChanges = false;
      
      const updatedCampaigns = campaigns.map(campaign => {
        if (!campaign.activateOn || !campaign.completeOn) return campaign;
        
        const newStatus = calculateStatus(campaign.activateOn, campaign.completeOn);
        if (newStatus !== campaign.status) {
          hasChanges = true;
          return { ...campaign, status: newStatus };
        }
        return campaign;
      });

      if (hasChanges) {
        setCampaigns(updatedCampaigns);
        // In a real production app, we would also update the background database here
        // for current session visibility, local state update is sufficient
        toast.info("Some campaign statuses have been updated based on their schedule.");
      }
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [campaigns]);

  const validateStep = (step: number) => {
    if (step === 1) {
      if (!formData.name) {
        toast.error("Campaign name is required");
        return false;
      }
      if (canManageTenants && !formData.tenantId && !formData.newTenantName) {
        toast.error("Please select a tenant or provide a name for a new one");
        return false;
      }
      if (!formData.activateOn || !formData.completeOn) {
        toast.error("Activation and completion dates are required");
        return false;
      }
      if (new Date(formData.activateOn) >= new Date(formData.completeOn)) {
        toast.error("Completion date must be after activation date");
        return false;
      }
    }
    if (step === 3) {
      if (formData.prizes.length === 0) {
        toast.error("Please add at least one prize");
        return false;
      }
      const invalidPrize = formData.prizes.find(p => !p.name || p.quantity <= 0);
      if (invalidPrize) {
        toast.error("All prizes must have a name and quantity > 0");
        return false;
      }
    }
    if (step === 4) {
      if (formData.rules.channels.length === 0) {
        toast.error("At least one participation channel must be selected");
        return false;
      }
      
      // Validate channel configurations
      if (formData.rules.channels.includes("web") && !formData.rules.channelConfig.web.url) {
        toast.error("Web URL is required");
        return false;
      }
      if (formData.rules.channels.includes("sms") && !formData.rules.channelConfig.sms.phone) {
        toast.error("SMS phone number is required");
        return false;
      }
      if (formData.rules.channels.includes("ussd") && !formData.rules.channelConfig.ussd.code) {
        toast.error("USSD short code is required");
        return false;
      }
      if (formData.rules.channels.includes("whatsapp") && !formData.rules.channelConfig.whatsapp.phone) {
        toast.error("WhatsApp number is required");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => prev - 1);
  };

  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const status = calculateStatus(formData.activateOn, formData.completeOn);
      
      let finalTenantId = formData.tenantId;

      // Handle new tenant creation if needed
      if (canManageTenants && formData.tenantId === "new" && formData.newTenantName) {
        try {
          const response = await api.post("/tenants", { name: formData.newTenantName });
          const newTenant = response.tenant;
          const credentials = response.adminCredentials;
          
          if (!newTenant || !newTenant.id) {
            throw new Error("Invalid response from server during tenant creation");
          }
          
          finalTenantId = newTenant.id;
          setTenants(prev => [...(Array.isArray(prev) ? prev : []), newTenant]);
          
          if (credentials) {
            setNewTenantCredentials(credentials);
            setIsCredentialsDialogOpen(true);
          }
          
          toast.success(`New tenant "${formData.newTenantName}" created`);
        } catch (e) {
          toast.error("Failed to create new tenant");
          setIsSaving(false);
          return;
        }
      }

      const campaignData = {
        ...formData,
        tenantId: finalTenantId,
        status,
        updatedAt: new Date().toISOString(),
      };

      if (editingId) {
        // Update existing
        try {
          const updated = await api.put(`/campaigns/${editingId}`, campaignData);
          toast.success("Campaign updated successfully");
          // Optimistic update
          setCampaigns(prev => prev.map(c => c.id === editingId ? updated : c));
        } catch (e) {
          console.warn("API update failed, simulating local save", e);
          const updatedLocal = localCampaigns.map(c => c.id === editingId ? { ...c, ...campaignData, id: editingId } : c);
          setLocalCampaigns(updatedLocal);
          setCampaigns(prev => prev.map(c => c.id === editingId ? { ...c, ...campaignData, id: editingId } : c));
          toast.success("Campaign updated (Local Session)");
        }
      } else {
        // Create new
        try {
          const newDoc = await api.post("/campaigns", {
            ...campaignData,
            createdAt: new Date().toISOString(),
          });
          toast.success(`Campaign ${status === 'active' ? 'launched' : 'scheduled'} successfully`);
          // Optimistic update
          setCampaigns(prev => [newDoc, ...prev]);
        } catch (e) {
          console.warn("API create failed, simulating local save", e);
          const mockId = `c_${Math.random().toString(36).substr(2, 9)}`;
          const newCampaign = { ...campaignData, id: mockId, createdAt: new Date() };
          setLocalCampaigns(prev => [newCampaign, ...prev]);
          setCampaigns(prev => [newCampaign, ...prev]);
          toast.success(`Campaign ${status === 'active' ? 'launched' : 'scheduled'} (Local Session)`);
        }
      }

      setIsDialogOpen(false);
      resetForm();
      // Only fetch if we are online/connected, otherwise we trust our local update
      if (navigator.onLine) {
        await fetchCampaigns();
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error(editingId ? "Failed to update campaign" : "Failed to create campaign");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (campaign: any) => {
    setEditingId(campaign.id);
    setFormData({
      name: campaign.name,
      tenantId: campaign.tenantId || userTenantId || "",
      newTenantName: "",
      description: campaign.description || "",
      type: campaign.type,
      subType: campaign.subType || "standard",
      predictionOptions: campaign.predictionOptions || [],
      nominees: campaign.nominees || [],
      activateOn: campaign.activateOn || "",
      completeOn: campaign.completeOn || "",
      probability: campaign.probability || 10,
      votingPrice: campaign.votingPrice || 0,
      prizes: campaign.prizes || [],
      rules: campaign.rules || {
        requireEmail: true,
        requirePhone: true,
        maxEntriesPerUser: 1,
        channels: ["web"],
        channelConfig: {
          web: { url: "" },
          sms: { phone: "" },
          ussd: { code: "" },
          whatsapp: { phone: "" },
        }
      }
    });

    // Ensure channelConfig exists if rules exist
    if (campaign.rules && !campaign.rules.channelConfig) {
      setFormData(prev => ({
        ...prev,
        rules: {
          ...prev.rules,
          channelConfig: {
            web: { url: "" },
            sms: { phone: "" },
            ussd: { code: "" },
            whatsapp: { phone: "" },
            ...(campaign.rules.channels.includes('web') ? { web: { url: campaign.rules.webUrl || "" } } : {}),
            ...(campaign.rules.channels.includes('sms') ? { sms: { phone: campaign.rules.smsNumber || "" } } : {}),
            ...(campaign.rules.channels.includes('ussd') ? { ussd: { code: campaign.rules.ussdCode || "" } } : {}),
            ...(campaign.rules.channels.includes('whatsapp') ? { whatsapp: { phone: campaign.rules.whatsappNumber || "" } } : {}),
          }
        }
      }));
    }
    setCurrentStep(1);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this campaign? This action cannot be undone.")) return;
    
    try {
      await api.delete(`/campaigns/${id}`);
      toast.success("Campaign deleted");
      setCampaigns(prev => prev.filter(c => c.id !== id));
      setLocalCampaigns(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      console.warn("API delete failed, deleting locally", error);
      setCampaigns(prev => prev.filter(c => c.id !== id));
      setLocalCampaigns(prev => prev.filter(c => c.id !== id));
      toast.success("Campaign deleted (Local Session)");
    }
  };

  const handleDuplicate = async (campaign: any) => {
    try {
      const { id, createdAt, updatedAt, ...rest } = campaign;
      const newCampaign = await api.post("/campaigns", {
        ...rest,
        name: `${rest.name} (Copy)`,
        status: "draft",
        createdAt: new Date().toISOString(),
      });
      toast.success("Campaign duplicated");
      // Optimistic update
      setCampaigns(prev => [newCampaign, ...prev]);
    } catch (error) {
      toast.error("Failed to duplicate campaign");
    }
  };

  const calculateStatus = (startDate: string, endDate: string) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (now < start) return "scheduled";
    if (now >= start && now <= end) return "active";
    return "completed";
  };

  const getAnalytics = () => {
    const total = campaigns.length;
    const active = campaigns.filter(c => c.status === "active").length;
    const scheduled = campaigns.filter(c => c.status === "scheduled").length;
    const completed = campaigns.filter(c => c.status === "completed").length;
    
    return { total, active, scheduled, completed };
  };

  const stats = getAnalytics();
  
  const handleExport = () => {
    if (filteredCampaigns.length === 0) {
      toast.error("No campaigns to export");
      return;
    }
    const exportData = filteredCampaigns.map(c => ({
      ID: c.id,
      Name: c.name,
      Type: c.type,
      SubType: c.subType || "standard",
      Status: c.status,
      StartDate: c.activateOn || c.startDate,
      EndDate: c.completeOn || c.endDate,
      Probability: `${c.probability}%`,
      EntryPrice: c.votingPrice
    }));
    exportToCSV(exportData, `Campaigns_${new Date().toISOString().split('T')[0]}`);
    toast.success("Campaign data exported");
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      const targetField = formData.subType === "prediction" ? "predictionOptions" : "nominees";
      const existingOptions = formData[targetField] as string[];

      // Simple CSV parsing (works for one column or comma separated)
      const lines = content.split(/\r?\n/);
      const newEntries = lines
        .map(line => line.split(',')[0].trim()) // Take first column
        .filter(name => name.length > 0 && !existingOptions.includes(name));

      if (newEntries.length > 0) {
        setFormData(prev => ({
          ...prev,
          [targetField]: [...existingOptions, ...newEntries]
        }));
        toast.success(`Added ${newEntries.length} ${formData.subType === "prediction" ? "nominees" : "entries"} from CSV`);
      } else {
        toast.info("No new unique entries found in file");
      }
      
      // Reset input
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  const calculateProgress = (startDate: string | undefined, endDate: string | undefined) => {
    if (!startDate || !endDate) return 0;
    const now = new Date().getTime();
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    
    if (isNaN(start) || isNaN(end)) return 0;
    if (now < start) return 0;
    if (now > end) return 100;
    
    const total = end - start;
    if (total <= 0) return 100;
    const elapsed = now - start;
    return Math.min(Math.round((elapsed / total) * 100), 100);
  };

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      name: "",
      tenantId: userTenantId || "",
      newTenantName: "",
      description: "",
      type: "random_draw",
      subType: "standard",
      predictionOptions: [],
      nominees: [],
      activateOn: "",
      completeOn: "",
      probability: 10,
      votingPrice: 0,
      prizes: [],
      rules: {
        requireEmail: true,
        requirePhone: true,
        maxEntriesPerUser: 1,
        channels: ["web"],
        channelConfig: {
          web: { url: "" },
          sms: { phone: "" },
          ussd: { code: "" },
          whatsapp: { phone: "" },
        }
      }
    });
    setCurrentStep(1);
  };

  const addPrize = () => {
    const newPrize: Prize = {
      id: crypto.randomUUID(),
      name: "",
      quantity: 1,
      value: "",
    };
    setFormData({ ...formData, prizes: [...formData.prizes, newPrize] });
  };

  const updatePrize = (id: string, updates: Partial<Prize>) => {
    setFormData({
      ...formData,
      prizes: formData.prizes.map(p => p.id === id ? { ...p, ...updates } : p)
    });
  };

  const removePrize = (id: string) => {
    setFormData({
      ...formData,
      prizes: formData.prizes.filter(p => p.id !== id)
    });
  };

  const toggleChannel = (channel: string) => {
    const channels = formData.rules.channels.includes(channel)
      ? formData.rules.channels.filter(c => c !== channel)
      : [...formData.rules.channels, channel];
    setFormData({ ...formData, rules: { ...formData.rules, channels } });
  };

  const updateChannelConfig = (channel: string, field: string, value: string) => {
    setFormData({
      ...formData,
      rules: {
        ...formData.rules,
        channelConfig: {
          ...formData.rules.channelConfig,
          [channel]: { 
            ...(formData.rules.channelConfig as any)[channel], 
            [field]: value 
          }
        }
      }
    });
  };

  const filteredCampaigns = (campaigns || []).filter(campaign => {
    const matchesSearch = (campaign.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (campaign.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || campaign.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-sans">Campaign Management</h1>
          <p className="text-muted-foreground font-sans">Strategic oversight and lifecycle control of all promotional activities.</p>
        </div>
        
        <PermissionGate allowedRoles={["super_admin", "tenant_service_admin", "tenant_admin"]}>
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2 border-slate-200 text-slate-600 hover:bg-slate-50 font-medium" onClick={handleExport}>
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            {/* Setup Dialog */}
      <Dialog open={isSetupDialogOpen} onOpenChange={setIsSetupDialogOpen}>
        <DialogContent className="sm:max-w-[500px] font-sans">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-blue-600" />
              Campaign Wallet Setup
            </DialogTitle>
            <p className="text-xs text-slate-500">Configure payment collection for "{setupCampaign?.name}"</p>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <div className="flex items-center justify-between p-4 rounded-xl border bg-slate-50">
              <div className="space-y-0.5">
                <Label className="text-sm font-bold">Enable Payment Collection</Label>
                <p className="text-[11px] text-slate-500">Allow users to pay via wallet for entries.</p>
              </div>
              <Checkbox 
                checked={setupConfig.isPaymentEnabled} 
                onCheckedChange={(checked) => setSetupConfig({ ...setupConfig, isPaymentEnabled: !!checked })}
              />
            </div>

            <AnimatePresence>
              {setupConfig.isPaymentEnabled && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase text-slate-400">Payment Provider</Label>
                    <Select 
                      value={setupConfig.paymentProvider} 
                      onValueChange={(v) => setSetupConfig({ ...setupConfig, paymentProvider: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="direct_pay">Direct Mobile Money</SelectItem>
                        <SelectItem value="paystack">Paystack Integration</SelectItem>
                        <SelectItem value="flutterwave">Flutterwave</SelectItem>
                        <SelectItem value="stripe">Stripe (USD)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase text-slate-400">Wallet Public Key / API Key</Label>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <Input 
                        placeholder="pk_test_..." 
                        className="pl-10"
                        value={setupConfig.walletAddress}
                        onChange={(e) => setSetupConfig({ ...setupConfig, walletAddress: e.target.value })}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400">Enter the public identifier for your configured provider.</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase text-slate-400">Default Currency</Label>
                    <Select 
                      value={setupConfig.currency} 
                      onValueChange={(v) => setSetupConfig({ ...setupConfig, currency: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GHS">GHS (Ghana Cedi)</SelectItem>
                        <SelectItem value="NGN">NGN (Nigerian Naira)</SelectItem>
                        <SelectItem value="USD">USD (US Dollar)</SelectItem>
                        <SelectItem value="KES">KES (Kenyan Shilling)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-4 pt-4 border-t">
                    <Label className="text-xs font-bold uppercase text-slate-500">Fees & Charges</Label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs text-slate-400">Service Fee</Label>
                        <Input 
                          type="number" 
                          placeholder="0.00" 
                          value={setupConfig.serviceFee}
                          onChange={(e) => setSetupConfig({ ...setupConfig, serviceFee: parseFloat(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-slate-400">Charge Type</Label>
                        <Select 
                          value={setupConfig.chargeType} 
                          onValueChange={(v: any) => setSetupConfig({ ...setupConfig, chargeType: v })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="flat">Flat Amount</SelectItem>
                            <SelectItem value="percentage">Percentage (%)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400">Specify any processing fees or platform charges applied to successful entries.</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <DialogFooter className="bg-slate-50 p-4 -mx-6 -mb-6 border-t">
            <Button 
              variant="ghost" 
              onClick={() => setIsSetupDialogOpen(false)}
              className="font-medium"
            >
              Cancel
            </Button>
            <Button 
              className="bg-blue-600 hover:bg-blue-700 font-bold"
              onClick={handleSaveSetup}
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save Configuration"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isTemplatesDialogOpen} onOpenChange={setIsTemplatesDialogOpen}>
              <DialogTrigger 
                render={
                  <Button variant="outline" className="gap-2 border-slate-200 text-slate-600 hover:bg-slate-50 font-medium">
                    <LayoutTemplate className="h-4 w-4" /> Templates
                  </Button>
                }
              />
              <DialogContent className="sm:max-w-[500px] font-sans">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <LayoutTemplate className="h-5 w-5 text-blue-600" />
                    Campaign Templates
                  </DialogTitle>
                </DialogHeader>
                <div className="py-4">
                  {templates.length === 0 ? (
                    <div className="text-center py-10 space-y-3">
                      <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                        <LayoutTemplate className="w-6 h-6 text-slate-300" />
                      </div>
                      <p className="text-sm text-slate-500">No templates saved yet.</p>
                      <p className="text-[11px] text-slate-400 max-w-[200px] mx-auto">Save any existing campaign as a template to reuse its configuration.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                      {templates.map((template) => (
                        <div key={template.id} className="p-4 border rounded-xl hover:border-blue-200 transition-all flex items-center justify-between group bg-white shadow-sm hover:shadow-md">
                          <div className="flex-1 cursor-pointer" onClick={() => useTemplate(template)}>
                            <h4 className="font-bold text-slate-900 group-hover:text-blue-600">{template.name}</h4>
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{template.description}</p>
                            <div className="flex gap-2 mt-2">
                              <Badge variant="outline" className="text-[10px] px-2 capitalize">{template.type.replace("_", " ")}</Badge>
                            </div>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="text-rose-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteTemplate(template.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger 
                render={
                  <Button className="gap-2 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 font-bold">
                    <Plus className="h-4 w-4" /> Create Campaign
                  </Button>
                }
              />
            <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden font-sans">
              <div className="flex h-[600px]">
                {/* Sidebar Steps */}
                <div className="w-1/3 bg-slate-50 border-r p-6 space-y-6">
                  <h2 className="font-bold text-slate-900">Campaign Wizard</h2>
                  <div className="space-y-4">
                    {[
                      { id: 1, label: "Basics", icon: Info },
                      { id: 2, label: "Mechanics", icon: Settings2 },
                      { id: 3, label: "Prizes", icon: Trophy },
                      { id: 4, label: "Rules", icon: ShieldCheck },
                      { id: 5, label: "Review", icon: CheckCircle2 },
                    ].map((s) => (
                      <div key={s.id} className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                          currentStep === s.id ? "bg-blue-600 text-white" : 
                          currentStep > s.id ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"
                        }`}>
                          {currentStep > s.id ? <CheckCircle2 className="w-4 h-4" /> : s.id}
                        </div>
                        <span className={`text-sm font-medium ${currentStep === s.id ? "text-slate-900" : "text-slate-500"}`}>
                          {s.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 flex flex-col">
                  <DialogHeader className="p-6 border-b shrink-0">
                    <DialogTitle>
                      {editingId ? "Edit Campaign" : (
                        <>
                          {currentStep === 1 && "Basic Information"}
                          {currentStep === 2 && "Campaign Mechanics"}
                          {currentStep === 3 && "Prize Structure"}
                          {currentStep === 4 && "Entry Rules"}
                          {currentStep === 5 && "Review & Launch"}
                        </>
                      )}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="flex-1 overflow-y-auto p-6">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentStep}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                      >
                        {currentStep === 1 && (
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label>Campaign Name</Label>
                              <Input 
                                placeholder="e.g. Summer Raffle 2026" 
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Description</Label>
                              <Input 
                                placeholder="Internal or external description" 
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label>Activate On</Label>
                                <Input 
                                  type="datetime-local" 
                                  value={formData.activateOn}
                                  onChange={(e) => setFormData({ ...formData, activateOn: e.target.value })}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Complete On</Label>
                                <Input 
                                  type="datetime-local" 
                                  value={formData.completeOn}
                                  onChange={(e) => setFormData({ ...formData, completeOn: e.target.value })}
                                />
                              </div>
                            </div>

                            {canManageTenants && (
                              <div className="space-y-4 border-t pt-4 mt-4">
                                <Label className="text-xs font-bold uppercase text-slate-500 flex items-center gap-2">
                                  <ShieldCheck className="h-3 w-3 text-blue-600" />
                                  Tenant Assignment
                                </Label>
                                <div className="space-y-2">
                                  <Label className="text-xs text-slate-400">Select Existing Tenant</Label>
                                  <Select 
                                    value={formData.tenantId} 
                                    onValueChange={(v) => setFormData({ ...formData, tenantId: v, newTenantName: "" })}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select a tenant" />
                                    </SelectTrigger>
                                    <SelectContent>
      {(tenants && Array.isArray(tenants) ? tenants : []).map(t => (
                                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                      ))}
                                      <SelectItem value="new">-- Create New Tenant --</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                
                                {formData.tenantId === "new" && (
                                  <motion.div 
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    className="space-y-2 pt-2 overflow-hidden"
                                  >
                                    <Label className="text-xs text-slate-400">New Tenant Name</Label>
                                    <Input 
                                      placeholder="e.g. Acme Corp" 
                                      value={formData.newTenantName}
                                      onChange={(e) => setFormData({ ...formData, newTenantName: e.target.value })}
                                      className="bg-blue-50/30 border-blue-100"
                                    />
                                    <p className="text-[10px] text-slate-400">A new tenant will be created and this campaign will be assigned to it.</p>
                                  </motion.div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {currentStep === 2 && (
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label>Campaign Type</Label>
                              <Select 
                                value={formData.type} 
                                onValueChange={(v) => setFormData({ ...formData, type: v })}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="random_draw">Random Draw</SelectItem>
                                  <SelectItem value="instant_win">Instant Win</SelectItem>
                                  <SelectItem value="coupon">Coupon</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            {formData.type === "random_draw" && (
                              <motion.div 
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-4 p-4 border rounded-xl bg-slate-50"
                              >
                                <div className="space-y-2">
                                  <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Lottery Mode</Label>
                                  <div className="grid grid-cols-2 gap-2">
                                    <Button
                                      type="button"
                                      variant={formData.subType === "standard" ? "default" : "outline"}
                                      onClick={() => setFormData({ ...formData, subType: "standard" })}
                                      className="text-xs h-9"
                                    >
                                      Standard Random
                                    </Button>
                                    <Button
                                      type="button"
                                      variant={formData.subType === "prediction" ? "default" : "outline"}
                                      onClick={() => setFormData({ ...formData, subType: "prediction" })}
                                      className="text-xs h-9"
                                    >
                                      Prediction Lottery
                                    </Button>
                                  </div>
                                </div>

                                {formData.subType === "standard" && (
                                  <div className="space-y-3 pt-2">
                                    <Label className="text-xs font-bold">Draw Nominees</Label>
                                    <div className="space-y-2">
                                      {(formData.nominees || []).map((opt: string, idx: number) => (
                                        <div key={idx} className="flex gap-2">
                                          <Input 
                                            value={opt}
                                            onChange={(e) => {
                                              const newOpts = [...formData.nominees];
                                              newOpts[idx] = e.target.value;
                                              setFormData({ ...formData, nominees: newOpts });
                                            }}
                                            placeholder={`Nominee ${idx + 1}`}
                                            className="h-8 text-xs bg-white"
                                          />
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-8 w-8 text-rose-400"
                                            onClick={() => {
                                              const newOpts = formData.nominees.filter((_, i) => i !== idx);
                                              setFormData({ ...formData, nominees: newOpts });
                                            }}
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      ))}
                                      <div className="flex gap-2">
                                        <Button 
                                          variant="outline" 
                                          size="sm" 
                                          className="flex-1 text-[10px] h-7 border-dashed"
                                          onClick={() => setFormData({ ...formData, nominees: [...formData.nominees, ""] })}
                                        >
                                          + Add Nominee
                                        </Button>
                                        <div className="relative">
                                          <input
                                            type="file"
                                            accept=".csv"
                                            onChange={handleCsvUpload}
                                            className="absolute inset-0 opacity-0 cursor-pointer w-full"
                                            title="Upload CSV"
                                          />
                                          <Button 
                                            variant="outline" 
                                            size="sm" 
                                            className="text-[10px] h-7 border-dashed gap-1"
                                          >
                                            <Upload className="h-3 w-3" /> 
                                            CSV
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                    <p className="text-[10px] text-slate-400 italic">Pre-populate a list of nominees for the random draw. CSV format supported.</p>
                                  </div>
                                )}

                                {formData.subType === "prediction" && (
                                  <div className="space-y-3 pt-2">
                                    <Label className="text-xs font-bold">Nominee List</Label>
                                    <div className="space-y-2">
                                      {(formData.predictionOptions || []).map((opt: string, idx: number) => (
                                        <div key={idx} className="flex gap-2">
                                          <Input 
                                            value={opt}
                                            onChange={(e) => {
                                              const newOpts = [...formData.predictionOptions];
                                              newOpts[idx] = e.target.value;
                                              setFormData({ ...formData, predictionOptions: newOpts });
                                            }}
                                            placeholder={`Option ${idx + 1}`}
                                            className="h-8 text-xs bg-white"
                                          />
                                          <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-8 w-8 text-rose-400"
                                            onClick={() => {
                                              const newOpts = formData.predictionOptions.filter((_, i) => i !== idx);
                                              setFormData({ ...formData, predictionOptions: newOpts });
                                            }}
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      ))}
                                      <div className="flex gap-2">
                                        <Button 
                                          variant="outline" 
                                          size="sm" 
                                          className="flex-1 text-[10px] h-7 border-dashed"
                                          onClick={() => setFormData({ ...formData, predictionOptions: [...formData.predictionOptions, ""] })}
                                        >
                                          + Add Nominee
                                        </Button>
                                        <div className="relative">
                                          <input
                                            type="file"
                                            accept=".csv"
                                            onChange={handleCsvUpload}
                                            className="absolute inset-0 opacity-0 cursor-pointer w-full"
                                            title="Upload CSV"
                                          />
                                          <Button 
                                            variant="outline" 
                                            size="sm" 
                                            className="text-[10px] h-7 border-dashed gap-1"
                                          >
                                            <Upload className="h-3 w-3" /> 
                                            CSV
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                    <p className="text-[10px] text-slate-400 italic">Example: Ghana vrs Nigeria. Users must pick one. CSV format supported.</p>
                                  </div>
                                )}
                              </motion.div>
                            )}

                            <div className="space-y-2">
                              <div className="flex justify-between items-center">
                                <Label>Winning Probability (%)</Label>
                                <span className="text-sm font-bold text-blue-600">{formData.probability}%</span>
                              </div>
                              <Input 
                                type="range" 
                                min="1" 
                                max="100" 
                                step="1"
                                value={formData.probability}
                                onChange={(e) => setFormData({ ...formData, probability: parseInt(e.target.value) })}
                                className="h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
                              />
                              <p className="text-[10px] text-slate-400">Controls the global win rate for instant prizes and automated draws.</p>
                            </div>
                            <div className="space-y-2">
                              <Label>Voting / Entry Price (KES)</Label>
                              <Input 
                                type="number" 
                                min="0"
                                value={formData.votingPrice}
                                onChange={(e) => setFormData({ ...formData, votingPrice: parseInt(e.target.value) || 0 })}
                              />
                              <p className="text-[10px] text-slate-400">Cost per entry or vote for this campaign.</p>
                            </div>
                            <div className="p-4 rounded-lg bg-blue-50 border border-blue-100 flex gap-3">
                              <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                              <p className="text-sm text-blue-700">
                                Selected type determines the processing engine and validator used for entry submission.
                              </p>
                            </div>
                          </div>
                        )}

                        {currentStep === 3 && (
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <Label>Prize Tiers</Label>
                              <Button variant="outline" size="sm" onClick={addPrize}>Add Prize</Button>
                            </div>
                            <div className="space-y-3">
                              {(formData.prizes || []).map((prize) => (
                                <div key={prize.id} className="p-3 border rounded-lg bg-slate-50 flex items-end gap-3">
                                  <div className="flex-1 space-y-2">
                                    <Label className="text-xs">Prize Name</Label>
                                    <Input 
                                      placeholder="e.g. Grand Prize" 
                                      className="bg-white"
                                      value={prize.name}
                                      onChange={(e) => updatePrize(prize.id, { name: e.target.value })}
                                    />
                                  </div>
                                  <div className="w-20 space-y-2">
                                    <Label className="text-xs">Qty</Label>
                                    <Input 
                                      type="number" 
                                      className="bg-white"
                                      value={prize.quantity}
                                      onChange={(e) => updatePrize(prize.id, { quantity: parseInt(e.target.value) || 0 })}
                                    />
                                  </div>
                                  <div className="w-24 space-y-2">
                                    <Label className="text-xs">Value</Label>
                                    <Input 
                                      placeholder="Amount" 
                                      className="bg-white"
                                      value={prize.value}
                                      onChange={(e) => updatePrize(prize.id, { value: e.target.value })}
                                    />
                                  </div>
                                  <Button variant="ghost" size="icon" className="text-rose-500" onClick={() => removePrize(prize.id)}>
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {currentStep === 4 && (
                          <div className="space-y-6">
                            <div className="space-y-4">
                              <Label>Participation Channels & Specs</Label>
                              <div className="grid grid-cols-2 gap-4">
                                {["Web", "SMS", "USSD", "WhatsApp"].map((ch) => {
                                  const key = ch.toLowerCase();
                                  const isActive = formData.rules.channels.includes(key);
                                  return (
                                    <div key={ch} className={`flex flex-col space-y-2 p-3 border rounded-lg transition-colors ${isActive ? "bg-blue-50/50 border-blue-200" : "bg-white"}`}>
                                      <div className="flex items-center space-x-2">
                                        <Checkbox 
                                          id={ch} 
                                          checked={isActive}
                                          onCheckedChange={() => toggleChannel(key)}
                                        />
                                        <label htmlFor={ch} className="text-sm font-medium leading-none cursor-pointer">
                                          {ch}
                                        </label>
                                      </div>
                                      {isActive && (
                                        <motion.div 
                                          initial={{ opacity: 0, height: 0 }}
                                          animate={{ opacity: 1, height: "auto" }}
                                          className="pt-2"
                                        >
                                          {key === "web" && (
                                            <Input 
                                              placeholder="https://campaign-url.com" 
                                              className="h-8 text-xs bg-white" 
                                              value={formData.rules.channelConfig.web.url}
                                              onChange={(e) => updateChannelConfig("web", "url", e.target.value)}
                                            />
                                          )}
                                          {key === "sms" && (
                                            <Input 
                                              placeholder="SMS Phone Number" 
                                              className="h-8 text-xs bg-white" 
                                              value={formData.rules.channelConfig.sms.phone}
                                              onChange={(e) => updateChannelConfig("sms", "phone", e.target.value)}
                                            />
                                          )}
                                          {key === "ussd" && (
                                            <Input 
                                              placeholder="Short code (e.g. *123#)" 
                                              className="h-8 text-xs bg-white" 
                                              value={formData.rules.channelConfig.ussd.code}
                                              onChange={(e) => updateChannelConfig("ussd", "code", e.target.value)}
                                            />
                                          )}
                                          {key === "whatsapp" && (
                                            <Input 
                                              placeholder="WhatsApp Number" 
                                              className="h-8 text-xs bg-white" 
                                              value={formData.rules.channelConfig.whatsapp.phone}
                                              onChange={(e) => updateChannelConfig("whatsapp", "phone", e.target.value)}
                                            />
                                          )}
                                        </motion.div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            
                            <div className="space-y-4">
                              <Label>Entry Restrictions</Label>
                              <div className="grid gap-4">
                                <div className="flex items-center justify-between">
                                  <Label className="text-sm cursor-pointer" htmlFor="reqEmail">Require Email Verification</Label>
                                  <Checkbox 
                                    id="reqEmail" 
                                    checked={formData.rules.requireEmail}
                                    onCheckedChange={(v) => setFormData({ ...formData, rules: { ...formData.rules, requireEmail: !!v } })}
                                  />
                                </div>
                                <div className="flex items-center justify-between">
                                  <Label className="text-sm cursor-pointer" htmlFor="reqPhone">Require Phone Verification</Label>
                                  <Checkbox 
                                    id="reqPhone" 
                                    checked={formData.rules.requirePhone}
                                    onCheckedChange={(v) => setFormData({ ...formData, rules: { ...formData.rules, requirePhone: !!v } })}
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label className="text-sm">Max Entries Per User</Label>
                                  <Input 
                                    type="number" 
                                    value={formData.rules.maxEntriesPerUser}
                                    onChange={(e) => setFormData({ ...formData, rules: { ...formData.rules, maxEntriesPerUser: parseInt(e.target.value) || 1 } })}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {currentStep === 5 && (
                          <div className="space-y-6">
                            <div className="p-4 rounded-xl border bg-slate-50 space-y-4">
                              <div>
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Campaign Identity</h4>
                                <p className="text-lg font-bold text-slate-900">{formData.name}</p>
                                <p className="text-sm text-slate-500">{formData.description || "No description provided."}</p>
                              </div>
                              <div className="flex gap-8">
                                <div>
                                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Type</h4>
                                  <Badge variant="secondary" className="mt-1 capitalize">{formData.type.replace("_", " ")}</Badge>
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Win Probability</h4>
                                  <p className="text-sm font-medium mt-1">{formData.probability}%</p>
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Entry Price</h4>
                                  <p className="text-sm font-medium mt-1">KES {formData.votingPrice}</p>
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Timeline</h4>
                                  <p className="text-sm font-medium">
                                    {new Date(formData.activateOn).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} 
                                    <span className="mx-1 text-slate-300">→</span>
                                    {new Date(formData.completeOn).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                  </p>
                                </div>
                              </div>
                              <div>
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Prizes ({formData.prizes.length})</h4>
                                <div className="flex flex-wrap gap-2 mt-1">
                                  {(formData.prizes || []).map(p => (
                                    <Badge key={p.id} variant="outline" className="bg-white">
                                      {p.quantity}x {p.name}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <div className="p-4 rounded-xl border bg-slate-50 space-y-3">
                              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Channel Details</h4>
                              <div className="grid grid-cols-2 gap-3">
                                {(formData.rules?.channels || []).map(ch => (
                                  <div key={ch} className="p-2 border rounded bg-white">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">{ch}</p>
                                    <p className="text-sm font-medium truncate mt-1">
                                      {ch === "web" && formData.rules.channelConfig.web.url}
                                      {ch === "sms" && formData.rules.channelConfig.sms.phone}
                                      {ch === "ussd" && formData.rules.channelConfig.ussd.code}
                                      {ch === "whatsapp" && formData.rules.channelConfig.whatsapp.phone}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <DialogFooter className="p-6 border-t shrink-0 flex items-center justify-between">
                    <div className="flex gap-2">
                      {currentStep > 1 && (
                        <Button variant="outline" onClick={handleBack} className="gap-2">
                          <ArrowLeft className="w-4 h-4" /> Back
                        </Button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {currentStep < 5 ? (
                        <Button onClick={handleNext} className="gap-2">
                          Next <ArrowRight className="w-4 h-4" />
                        </Button>
                      ) : (
                        <Button 
                          onClick={handleSave} 
                          disabled={isSaving}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 min-w-[140px]"
                        >
                          {isSaving ? (
                            <>
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                               Saving...
                            </>
                          ) : (
                            <>
                              {editingId ? "Update Campaign" : "Launch Campaign"} <CheckCircle2 className="w-4 h-4" />
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </DialogFooter>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </PermissionGate>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Campaigns", value: stats.total, icon: LayoutTemplate, color: "bg-blue-50 text-blue-600" },
          { label: "Active Now", value: stats.active, icon: Zap, color: "bg-amber-50 text-amber-600" },
          { label: "Scheduled", value: stats.scheduled, icon: Calendar, color: "bg-purple-50 text-purple-600" },
          { label: "Completed", value: stats.completed, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-600" },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-4 rounded-xl border bg-white shadow-sm flex items-center gap-3 overflow-hidden"
          >
            <div className={`p-2.5 rounded-lg shrink-0 ${stat.color}`}>
              <stat.icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">{stat.label}</p>
              <p className="text-xl font-bold text-slate-900">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row items-start md:items-center gap-4 bg-white p-4 rounded-xl border shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search campaigns..." 
            className="pl-9 bg-slate-50 border-none shadow-none" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg w-full md:w-auto overflow-x-auto scrollbar-hide">
          {["all", "scheduled", "active", "completed", "cancelled"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all capitalize whitespace-nowrap ${
                statusFilter === status 
                  ? "bg-white text-blue-600 shadow-sm" 
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow>
              <TableHead className="w-[300px]">NAME</TableHead>
              {canManageTenants && <TableHead>TENANT</TableHead>}
              <TableHead>TYPE</TableHead>
              <TableHead>STATUS</TableHead>
              <TableHead>TIMELINE</TableHead>
              <TableHead className="text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCampaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canManageTenants ? 6 : 5} className="h-32 text-center text-slate-400">
                  {loading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      Fetching data...
                    </div>
                  ) : searchQuery || statusFilter !== "all" ? "No campaigns match your filters." : "No campaigns configured for this tenant."}
                </TableCell>
              </TableRow>
            ) : (
              filteredCampaigns.map((campaign) => (
                <TableRow key={campaign.id} className="hover:bg-slate-50/50 transition-colors">
                  <TableCell className="font-semibold text-slate-700">
                    <div>
                      {campaign.name}
                      {campaign.description && (
                        <p className="font-normal text-xs text-slate-400 mt-0.5 truncate max-w-xs">{campaign.description}</p>
                      )}
                      
                      {campaign.status === "active" && (
                        <div className="mt-2 w-full max-w-[200px] space-y-1">
                          <div className="flex justify-between items-center text-[9px] uppercase tracking-wider font-bold text-slate-400">
                            <span>Progress</span>
                            <span>{calculateProgress(campaign.activateOn || campaign.startDate, campaign.completeOn || campaign.endDate)}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${calculateProgress(campaign.activateOn || campaign.startDate, campaign.completeOn || campaign.endDate)}%` }}
                              transition={{ duration: 1, ease: "easeOut" }}
                              className="h-full bg-blue-500 rounded-full"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  {canManageTenants && (
                    <TableCell>
                      <Badge variant="secondary" className="bg-blue-50 text-blue-700 hover:bg-blue-100 border-none font-medium">
                        {(Array.isArray(tenants) ? tenants : []).find(t => t.id === campaign.tenantId)?.name || campaign.tenantId || "N/A"}
                      </Badge>
                    </TableCell>
                  )}
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge variant="outline" className="bg-slate-50 capitalize w-fit">
                        {campaign.type.replace("_", " ")}
                      </Badge>
                      {campaign.subType && campaign.subType !== "standard" && (
                        <span className="text-[10px] text-slate-400 font-medium uppercase px-1">
                          {campaign.subType}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={
                        campaign.status === "active" ? "default" : 
                        campaign.status === "scheduled" ? "outline" : "secondary"
                      }
                      className={
                        campaign.status === "active" ? "bg-emerald-500 hover:bg-emerald-600" :
                        campaign.status === "scheduled" ? "border-blue-200 text-blue-600 bg-blue-50" :
                        "bg-slate-100 text-slate-500"
                      }
                    >
                      {campaign.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">
                    <div className="flex flex-col text-xs">
                      <div className="flex items-center gap-1 text-slate-600 font-medium">
                        <Calendar className="h-3 w-3" />
                        {(campaign.activateOn || campaign.startDate) ? new Date(campaign.activateOn || campaign.startDate).toLocaleDateString() : 'N/A'}
                      </div>
                      <div className="text-slate-400 mt-0.5">
                        {(campaign.activateOn || campaign.startDate) ? new Date(campaign.activateOn || campaign.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 w-8 p-0"
                        onClick={() => handleView(campaign)}
                      >
                        <Eye className="h-4 w-4 text-slate-400" />
                      </Button>
                      
                      <PermissionGate allowedRoles={["super_admin", "tenant_service_admin", "tenant_admin"]}>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end" className="w-48 font-sans">
                            <DropdownMenuItem onClick={() => handleOpenSetup(campaign)} className="gap-2">
                              <Settings2 className="h-4 w-4" /> Setup
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEdit(campaign)} className="gap-2">
                              <Edit2 className="h-4 w-4" /> Edit Campaign
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDuplicate(campaign)} className="gap-2">
                              <Copy className="h-4 w-4" /> Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleSaveAsTemplate(campaign)} className="gap-2" disabled={isSavingTemplate}>
                              <Save className="h-4 w-4" /> {isSavingTemplate ? "Saving..." : "Save as Template"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              onClick={() => handleDelete(campaign.id)} 
                              className="gap-2 text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" /> Delete Campaign
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </PermissionGate>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[550px] font-sans">
          <DialogHeader>
            <DialogTitle>Campaign Details</DialogTitle>
          </DialogHeader>
          {viewingCampaign && (
            <div className="space-y-6 py-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{viewingCampaign.name}</h3>
                  <Badge variant="outline" className="mt-1 capitalize">
                    {viewingCampaign.type.replace("_", " ")}
                    {viewingCampaign.subType === "prediction" && " (Prediction Lottery)"}
                  </Badge>
                </div>
                <Badge 
                  className={
                    viewingCampaign.status === "active" ? "bg-emerald-500" :
                    viewingCampaign.status === "scheduled" ? "bg-blue-500" :
                    "bg-slate-500"
                  }
                >
                  {viewingCampaign.status}
                </Badge>
              </div>

              <div className="flex gap-2 p-1 bg-slate-100 rounded-lg shrink-0 overflow-x-auto">
                <Button variant="ghost" size="sm" className="bg-white text-[11px] font-bold h-7 shadow-sm">Overview</Button>
                <Button variant="ghost" size="sm" className="text-[11px] font-bold h-7 opacity-60">Participants</Button>
                <Button variant="ghost" size="sm" className="text-[11px] font-bold h-7 opacity-60">Revenue</Button>
                <Button variant="ghost" size="sm" className="text-[11px] font-bold h-7 opacity-60">Audit Logs</Button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 border rounded-xl bg-white shadow-sm">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Win Prob.</p>
                  <p className="text-lg font-black text-blue-600">{viewingCampaign.probability}%</p>
                </div>
                <div className="p-3 border rounded-xl bg-white shadow-sm">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Entry Fee</p>
                  <p className="text-lg font-black text-slate-900">{viewingCampaign.votingPrice || 0}</p>
                </div>
                <div className="p-3 border rounded-xl bg-white shadow-sm">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">Prizes</p>
                  <p className="text-lg font-black text-slate-900">{viewingCampaign.prizes?.length || 0}</p>
                </div>
              </div>

              {viewingCampaign.subType === "prediction" && (viewingCampaign.predictionOptions || []).length > 0 && (
                <div className="space-y-3 p-4 rounded-xl bg-purple-50 border border-purple-100">
                  <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Prediction Nominees</p>
                  <div className="flex flex-wrap gap-2">
                    {(viewingCampaign.predictionOptions || []).map((opt: string, i: number) => (
                      <Badge key={i} className="bg-white text-purple-700 border-purple-200">
                        {opt}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-[10px] text-purple-400 italic">Participants must pick exactly one of these nominees.</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Date</p>
                  <p className="text-sm font-medium">{viewingCampaign.activateOn ? new Date(viewingCampaign.activateOn).toLocaleString() : 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">End Date</p>
                  <p className="text-sm font-medium">{viewingCampaign.completeOn ? new Date(viewingCampaign.completeOn).toLocaleString() : 'N/A'}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {viewingCampaign.description || "No description provided."}
                </p>
              </div>

              {viewingCampaign.prizes && (viewingCampaign.prizes || []).length > 0 && (
                <div className="space-y-3">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Prize Structure</p>
                  <div className="grid gap-2">
                    {(viewingCampaign.prizes || []).map((p: any) => (
                      <div key={p.id} className="flex justify-between p-2 border rounded-lg bg-slate-50 text-sm">
                        <span className="font-medium text-slate-700">{p.name} <span className="text-slate-400">x{p.quantity}</span></span>
                        <span className="text-blue-600 font-bold">{p.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Channels</p>
                <div className="flex gap-2">
                  {(viewingCampaign.rules?.channels || []).map((ch: string) => (
                    <Badge key={ch} variant="secondary" className="capitalize px-3 py-1 bg-slate-100 text-slate-700">
                      {ch}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>Close</Button>
            <PermissionGate allowedRoles={["super_admin", "tenant_service_admin", "tenant_admin"]}>
              <Button onClick={() => {
                setIsViewDialogOpen(false);
                handleEdit(viewingCampaign);
              }} className="bg-blue-600">Edit Campaign</Button>
            </PermissionGate>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Tenant Credentials Dialog */}
      <Dialog open={isCredentialsDialogOpen} onOpenChange={setIsCredentialsDialogOpen}>
        <DialogContent className="sm:max-w-[400px] font-sans border-none shadow-2xl p-0 overflow-hidden rounded-2xl">
          <div className="bg-slate-900 p-6 text-white text-center space-y-2">
            <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/20">
              <ShieldCheck className="h-8 w-8 text-white" />
            </div>
            <DialogTitle className="text-xl font-black">Provisioning Successful</DialogTitle>
            <p className="text-slate-400 text-xs">Administrative credentials have been generated for the new tenant.</p>
          </div>
          
          <div className="p-6 space-y-6 bg-white">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400">Admin Email</Label>
                <div className="flex gap-2">
                  <Input readOnly value={newTenantCredentials?.email || ""} className="bg-slate-50 font-mono text-sm" />
                  <Button 
                    variant="outline" 
                    size="icon" 
                    onClick={() => {
                      navigator.clipboard.writeText(newTenantCredentials?.email || "");
                      toast.success("Email copied to clipboard");
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-slate-400">Temporary Password</Label>
                <div className="flex gap-2">
                  <Input readOnly value={newTenantCredentials?.password || ""} className="bg-slate-50 font-mono text-sm" />
                  <Button 
                    variant="outline" 
                    size="icon" 
                    onClick={() => {
                      navigator.clipboard.writeText(newTenantCredentials?.password || "");
                      toast.success("Password copied to clipboard");
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex gap-3">
              <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-[11px] text-amber-800 leading-relaxed font-medium">
                Please securely relay these credentials to the client. The administrator will be prompted to change their password upon first login.
              </p>
            </div>

            <Button className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold h-11" onClick={() => setIsCredentialsDialogOpen(false)}>
              Got it, Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
