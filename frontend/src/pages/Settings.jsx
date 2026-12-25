import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "react-toastify";
import { Save, LogOut } from "lucide-react";

import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { Button, Card, Input, PageHeader, TableSkeleton } from "../components/ui";

export default function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [biz, setBiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  useEffect(() => {
    api("/business")
      .then((res) => {
        setBiz(res.data);
        if (res.data) {
          setForm({
            name: res.data.name || "",
            business_type: res.data.business_type || "",
            gstin: res.data.gstin || "",
            currency: res.data.currency || "INR",
            address: res.data.address || {},
            contact: res.data.contact || {},
          });
        }
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  const set = (path, value) => {
    setForm((f) => {
      const next = { ...f };
      const keys = path.split(".");
      let cur = next;
      for (let i = 0; i < keys.length - 1; i++) {
        cur[keys[i]] = cur[keys[i]] || {};
        cur = cur[keys[i]];
      }
      cur[keys[keys.length - 1]] = value;
      return next;
    });
  };

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api("/business", { method: "PATCH", body: form });
      setBiz(res.data);
      toast.success("Business profile updated");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div>
        <PageHeader title="Settings" />
        <TableSkeleton />
      </div>
    );
  }

  if (!biz) {
    return (
      <Card className="p-8 text-center text-sm text-gray-500 dark:text-zinc-400">
        No business workspace found.
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Business settings" subtitle={`Workspace ID: ${biz.business_code}`} />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="obsidian-no-css-transition"
      >
        <Card className="p-6">
          <form onSubmit={save} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="Business name" value={form.name} onChange={(e) => set("name", e.target.value)} />
              <Input label="Business type" value={form.business_type || ""} onChange={(e) => set("business_type", e.target.value)} />
              <Input label="GSTIN" value={form.gstin || ""} onChange={(e) => set("gstin", e.target.value.toUpperCase())} />
              <Input label="Currency" value={form.currency} onChange={(e) => set("currency", e.target.value)} />
              <Input label="Phone" value={form.contact?.phone || ""} onChange={(e) => set("contact.phone", e.target.value)} />
              <Input label="Email" value={form.contact?.email || ""} onChange={(e) => set("contact.email", e.target.value)} />
            </div>
            <Input label="Address" value={form.address?.line1 || ""} onChange={(e) => set("address.line1", e.target.value)} />
            <div className="grid gap-5 sm:grid-cols-3">
              <Input label="City" value={form.address?.city || ""} onChange={(e) => set("address.city", e.target.value)} />
              <Input label="State" value={form.address?.state || ""} onChange={(e) => set("address.state", e.target.value)} />
              <Input label="PIN" value={form.address?.pincode || ""} onChange={(e) => set("address.pincode", e.target.value)} />
            </div>
            <div className="flex justify-end pt-1">
              <Button type="submit" loading={saving}>
                <Save size={15} /> Save changes
              </Button>
            </div>
          </form>
        </Card>

        <Card className="mt-6 border-rose-200 bg-rose-50/50 p-6 dark:border-rose-500/25 dark:bg-rose-500/[0.04]">
          <h3 className="text-[15.5px] font-semibold text-gray-900 dark:text-white">
            Danger zone
          </h3>
          <p className="mt-1 text-[13.5px] text-gray-600 dark:text-zinc-400">
            Signing out ends your session. Your workspace and data remain secure.
          </p>
          <Button
            variant="danger"
            className="mt-4"
            onClick={async () => {
              await logout();
              navigate("/");
            }}
          >
            <LogOut size={15} /> Sign out
          </Button>
        </Card>
      </motion.div>
    </div>
  );
}
