import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Trophy, CheckCircle2, AlertCircle, Loader2, Phone, Mail, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";

export default function PublicEntryPage() {
  const { campaignId } = useParams();
  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  
  const [formData, setFormData] = useState({
    phone: "",
    email: "",
    name: "",
    prediction: ""
  });

  useEffect(() => {
    const fetchCampaign = async () => {
      try {
        const data = await api.get("/campaigns");
        const campaigns = Array.isArray(data) ? data : [];
        const found = campaigns.find((c: any) => c.id === campaignId);
        if (found) {
          setCampaign(found);
        } else {
          toast.error("Campaign not found or inactive.");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCampaign();
  }, [campaignId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.phone) {
      toast.error("Phone number is required");
      return;
    }

    setSubmitting(true);
    try {
      // Create or update participant
      // In server.ts we should have a POST /api/participants
      await api.post("/participants", {
        ...formData,
        campaignId,
        tenantId: campaign.tenantId,
        joined: new Date().toISOString().split('T')[0],
        entries: 1,
        status: "Active"
      });

      setSubmitted(true);
      toast.success("Entry successful! Good luck.");
    } catch (err) {
      toast.error("Failed to submit entry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <AlertCircle className="h-16 w-16 text-rose-500 mb-4" />
        <h1 className="text-2xl font-bold text-slate-900">Campaign Not Found</h1>
        <p className="text-slate-500 mb-6">The promotion you are looking for may have ended or is currently disabled.</p>
        <Link to="/landing">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/landing" className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 mb-8 transition-colors group">
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-medium">Back to Home</span>
        </Link>

        <AnimatePresence mode="wait">
          {!submitted ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="border-none shadow-2xl overflow-hidden rounded-3xl">
                <div className="h-2 bg-blue-600" />
                <CardHeader className="pt-8 pb-4 text-center">
                  <div className="mx-auto w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
                    <Trophy className="h-8 w-8 text-blue-600" />
                  </div>
                  <CardTitle className="text-3xl font-black tracking-tight">{campaign.name}</CardTitle>
                  <CardDescription className="px-4 mt-2">{campaign.description}</CardDescription>
                </CardHeader>
                <CardContent className="px-8 pb-10">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input 
                          id="phone" 
                          placeholder="+233 24 000 0000" 
                          className="pl-10 h-12 rounded-xl"
                          value={formData.phone}
                          onChange={e => setFormData({ ...formData, phone: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    {campaign.rules?.requireEmail && (
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input 
                            id="email" 
                            type="email"
                            placeholder="your@email.com" 
                            className="pl-10 h-12 rounded-xl"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                            required
                          />
                        </div>
                      </div>
                    )}

                    {campaign.subType === "prediction" && campaign.predictionOptions?.length > 0 && (
                      <div className="space-y-2">
                        <Label htmlFor="prediction">Your Prediction</Label>
                        <Select 
                          onValueChange={(v) => setFormData({ ...formData, prediction: v })}
                        >
                          <SelectTrigger className="h-12 rounded-xl bg-white shadow-sm">
                            <SelectValue placeholder="Select your prediction..." />
                          </SelectTrigger>
                          <SelectContent>
                            {campaign.predictionOptions.map((opt: string, idx: number) => (
                              <SelectItem key={idx} value={opt}>{opt}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="pt-4">
                      <Button 
                        type="submit" 
                        disabled={submitting} 
                        className="w-full h-14 text-lg font-bold bg-blue-600 hover:bg-blue-700 rounded-2xl shadow-lg shadow-blue-100"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin mr-2" />
                            Submitting...
                          </>
                        ) : "Enter Promotion"}
                      </Button>
                    </div>
                  </form>
                  <p className="mt-6 text-[10px] text-center text-slate-400 leading-relaxed uppercase tracking-widest font-bold">
                    By entering, you agree to our <span className="underline cursor-pointer">Terms & Conditions</span> and verify you are of legal age.
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="border-none shadow-2xl rounded-3xl overflow-hidden text-center">
                <div className="h-2 bg-emerald-500" />
                <CardHeader className="pt-12 pb-6">
                  <div className="mx-auto w-24 h-24 rounded-full bg-emerald-50 flex items-center justify-center mb-6">
                    <CheckCircle2 className="h-12 w-12 text-emerald-500" />
                  </div>
                  <CardTitle className="text-4xl font-black">You're In!</CardTitle>
                  <CardDescription className="text-lg mt-2">
                    Your entry for <strong>{campaign.name}</strong> has been successfully recorded.
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-8 pb-12 space-y-6">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <p className="text-xs font-bold text-emerald-700 uppercase tracking-widest mb-1">Confirmation Code</p>
                    <p className="text-2xl font-black text-slate-900 tracking-tighter uppercase">PN-{Math.random().toString(36).substr(2, 6)}</p>
                  </div>
                  <p className="text-sm text-slate-500">
                    Winners will be notified via SMS to <strong>{formData.phone}</strong> when the draw is conducted.
                  </p>
                  <Link to="/landing">
                    <Button variant="outline" size="lg" className="w-full rounded-2xl">
                      Back to Home
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
