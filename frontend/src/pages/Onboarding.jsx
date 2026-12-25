import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Building2, BadgeCheck, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";

import { api } from "../lib/api";
import { Button, Card, Input, Select } from "../components/ui";
import authStreaks from "../assets/auth-streaks.jpg";
import { EnergyBackdrop } from "../components/obsidian/EnergyBackdrop";

const BUSINESS_TYPES = [
  "Retail", "Wholesale", "Manufacturing", "Services", "Restaurant",
  "E-commerce", "Construction", "Healthcare", "Education", "Other",
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    business_type: "",
    gstin: "",
    address: { line1: "", city: "", state: "", pincode: "" },
    contact: { phone: "", email: "" },
    currency: "INR",
  });
  const [loading, setLoading] = useState(false);

  const set = (path, value) => {
    setForm((f) => {
      const next = { ...f };
      const keys = path.split(".");
      let cur = next;
      for (let i = 0; i < keys.length - 1; i++) cur = cur[keys[i]];
      cur[keys[keys.length - 1]] = value;
      return next;
    });
  };

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Business name is required");
      return;
    }
    setLoading(true);
    try {
      await api("/business/onboarding", { method: "POST", body: form });
      toast.success("Workspace created");
      navigate("/app", { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="obsidian-scope relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050505] p-4 sm:p-6">
      <EnergyBackdrop imageSrc={authStreaks} variant="auth" className="opacity-70" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="obsidian-no-css-transition relative z-10 w-full max-w-2xl"
      >
        <div className="mb-8 text-center">
          <div
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-white"
            style={{
              background: "linear-gradient(135deg, #ff4d1a 0%, #d93000 100%)",
              boxShadow: "inset 0 1px 0 rgba(255,244,235,0.4), 0 0 36px -8px rgba(255,69,0,0.65)",
            }}
          >
            <Building2 size={25} />
          </div>
          <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-white sm:text-[30px]">
            Set up your business workspace
          </h1>
          <p className="mt-2 text-[14px] text-[#a3a3a3]">
            This creates your private, isolated workspace. You can update these details later.
          </p>
        </div>

        <Card className="relative overflow-hidden border-white/[0.12] bg-[#0d0b0b]/85 p-6 backdrop-blur-xl sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(255,107,43,0.7), rgba(255,244,235,0.4), rgba(255,107,43,0.7), transparent)",
            }}
          />
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input
                label="Business name *"
                placeholder="e.g. Sharma Traders"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                required
              />
              <Select
                label="Business type"
                value={form.business_type}
                onChange={(e) => set("business_type", e.target.value)}
              >
                <option value="">Select type...</option>
                {BUSINESS_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
              <Input
                label="GSTIN (optional)"
                placeholder="22AAAAA0000A1Z5"
                value={form.gstin}
                onChange={(e) => set("gstin", e.target.value.toUpperCase())}
              />
              <Input
                label="Phone"
                placeholder="+91 98765 43210"
                value={form.contact.phone}
                onChange={(e) => set("contact.phone", e.target.value)}
              />
            </div>

            <Input
              label="Address line"
              placeholder="Street, area"
              value={form.address.line1}
              onChange={(e) => set("address.line1", e.target.value)}
            />
            <div className="grid gap-5 sm:grid-cols-3">
              <Input label="City" value={form.address.city} onChange={(e) => set("address.city", e.target.value)} />
              <Input label="State" value={form.address.state} onChange={(e) => set("address.state", e.target.value)} />
              <Input label="PIN code" value={form.address.pincode} onChange={(e) => set("address.pincode", e.target.value)} />
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              <BadgeCheck size={17} /> Create workspace
            </Button>
          </form>
        </Card>

        <p className="mt-5 flex items-center justify-center gap-2 text-[12px] text-[#9a9a9a]">
          <ShieldCheck size={14} className="text-[#ff6b2b]" />
          Your data is isolated with row-level security. Only you can access it.
        </p>
      </motion.div>
    </div>
  );
}
