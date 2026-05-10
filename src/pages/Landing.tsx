import React from "react";
import { useAuth } from "@/lib/auth";
import { Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trophy, ShieldCheck, Zap, BarChart3, Globe } from "lucide-react";
import { motion } from "motion/react";

const FeatureCard = ({ icon: Icon, title, description }: { icon: any, title: string, description: string }) => (
  <div className="p-6 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-4">
      <Icon className="w-6 h-6 text-blue-600" />
    </div>
    <h3 className="text-xl font-semibold mb-2">{title}</h3>
    <p className="text-slate-500 leading-relaxed">{description}</p>
  </div>
);

export default function LandingPage() {
  const { signIn, user, loading } = useAuth();

  if (loading) return null;
  if (user) return <Navigate to="/" />;

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <nav className="container mx-auto px-6 py-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-8 h-8 text-blue-600" />
          <span className="text-2xl font-bold tracking-tight">PromosPro</span>
        </div>
        <Link to="/login">
          <Button size="lg" className="rounded-full px-8">
            Launch Console
          </Button>
        </Link>
      </nav>

      <section className="container mx-auto px-6 pt-20 pb-32 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="px-4 py-2 rounded-full bg-blue-50 text-blue-700 text-sm font-medium mb-6 inline-block">
            Trusted by Enterprise Campaigns Globally
          </span>
          <h1 className="text-6xl md:text-7xl font-bold tracking-tighter mb-8 max-w-4xl">
            Modern Infrastructure for <span className="text-blue-600">Promotions & Lottery</span>
          </h1>
          <p className="text-xl text-slate-500 max-w-2xl mb-12 leading-relaxed">
            Scalable, secure, and compliance-first platform for managing raffles, 
            consumer promotions, and random draws with real-time analytics.
          </p>
          <div className="flex gap-4">
            <Link to="/login">
              <Button size="lg" className="h-14 px-10 text-lg rounded-xl shadow-lg shadow-blue-200">
                Get Started
              </Button>
            </Link>
            <Button variant="outline" size="lg" className="h-14 px-10 text-lg rounded-xl">
              View Documentation
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="bg-slate-50/50 py-32 border-y border-slate-100">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FeatureCard 
              icon={ShieldCheck} 
              title="Secure RNG" 
              description="Cryptographically secure random number generation for bullet-proof draws."
            />
            <FeatureCard 
              icon={Zap} 
              title="Real-time Processing" 
              description="Handle millions of entries with sub-second validation and processing."
            />
            <FeatureCard 
              icon={Globe} 
              title="Omnichannel" 
              description="Participate via Web, SMS, USSD, WhatsApp, or QR codes out of the box."
            />
            <FeatureCard 
              icon={BarChart3} 
              title="Deep Analytics" 
              description="Advanced reporting and fraud detection built in for every campaign."
            />
          </div>
        </div>
      </section>

      <footer className="py-20 text-center text-slate-400">
        <p>© 2026 PromosPro Enterprise. All rights reserved.</p>
      </footer>
    </div>
  );
}

// Fixed Navigate import issue
