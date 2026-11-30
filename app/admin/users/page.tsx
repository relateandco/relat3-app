"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../utils/supabaseClient";

interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  status: string;
  created_at: string;
}

export default function AdminPanelPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    const initAdmin = async () => {
      setLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      const { data: myProfile } = await supabase
        .from("profiles")
        .select("role, status")
        .eq("id", session.user.id)
        .single();

      if (!myProfile || myProfile.status !== "approved" || myProfile.role !== "admin") {
        router.push("/");
        return;
      }

      await fetchAllProfiles();
      setLoading(false);
    };

    initAdmin();
  }, [router, supabase]);

  const fetchAllProfiles = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching profiles:", error);
    } else if (data) {
      setProfiles(data);
    }
  };

  const handleApproveUser = async (userId: string) => {
    setProcessingId(userId);
    const { error } = await supabase
      .from("profiles")
      .update({ status: "approved" })
      .eq("id", userId);

    if (error) {
      alert("เกิดข้อผิดพลาดในการอนุมัติ: " + error.message);
    } else {
      setProfiles((prev) =>
        prev.map((p) => (p.id === userId ? { ...p, status: "approved" } : p))
      );
    }
    setProcessingId(null);
  };

  const handleRevokeUser = async (userId: string) => {
    if (!confirm("ต้องการระงับสิทธิ์ชั่วคราวของผู้ใช้นี้ใช่หรือไม่?")) return;
    setProcessingId(userId);
    const { error } = await supabase
      .from("profiles")
      .update({ status: "pending" })
      .eq("id", userId);

    if (error) {
      alert("เกิดข้อผิดพลาด: " + error.message);
    } else {
      setProfiles((prev) =>
        prev.map((p) => (p.id === userId ? { ...p, status: "pending" } : p))
      );
    }
    setProcessingId(null);
  };

  const handleRejectUser = async (userId: string, email: string) => {
    if (!confirm(`ยืนยันการลบข้อมูลคำขอสมัครของ ${email} ใช่หรือไม่?`)) return;
    setProcessingId(userId);
    const { error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (error) {
      alert("เกิดข้อผิดพลาดในการลบ: " + error.message);
    } else {
      setProfiles((prev) => prev.filter((p) => p.id !== userId));
    }
    setProcessingId(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center text-[#8C7A78] text-xs font-semibold">
        กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...
      </div>
    );
  }

  const pendingUsers = profiles.filter((p) => p.status !== "approved");
  const approvedUsers = profiles.filter((p) => p.status === "approved");

  return (
    <div className="min-h-screen bg-[#FDFBF7] p-6 md:p-10 text-[#4A3E3D]">
      <header className="max-w-4xl mx-auto flex items-center justify-between border-b border-[#E8DFD8] pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#3A2D28]">Admin Panel</h1>
          <p className="text-xs text-[#8C7A78] uppercase tracking-widest font-medium mt-0.5">
            จัดการสิทธิ์ผู้ใช้งาน Relate & Co.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchAllProfiles}
            className="bg-white hover:bg-[#FAF7F5] border border-[#E8DFD8] text-[#5C4F4D] px-3 py-1.5 rounded-xl text-xs font-semibold shadow-2xs cursor-pointer transition-all"
          >
            🔄 รีเฟรชรายชื่อ
          </button>
          <Link
            href="/"
            className="bg-[#8C5E48] hover:bg-[#734A36] text-white px-4 py-1.5 rounded-xl text-xs font-semibold shadow-2xs transition-all"
          >
            ← กลับหน้าหลัก
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto space-y-6">
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-[#E0D4CA]">
          <div className="flex items-center justify-between pb-3 border-b border-[#F7F2EE] mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <h2 className="text-base font-bold text-[#3A2D28]">
                ผู้สมัครใหม่ที่รออนุมัติ ({pendingUsers.length})
              </h2>
            </div>
          </div>

          {pendingUsers.length === 0 ? (
            <div className="text-xs text-[#8C7A78] bg-[#FAF7F5] p-6 rounded-xl border border-[#EFE8E2] text-center">
              ไม่มีรายการผู้สมัครที่รออนุมัติในขณะนี้
            </div>
          ) : (
            <div className="space-y-3">
              {pendingUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#FCFAF8] border border-amber-200/80"
                >
                  <div>
                    <p className="text-sm font-bold text-[#3A2D28]">
                      {user.full_name || "ไม่ระบุชื่อ"}
                    </p>
                    <p className="text-xs text-[#5C4F4D]">{user.email}</p>
                    <p className="text-[10px] text-[#8C7A78] mt-1">
                      สมัครเมื่อ: {new Date(user.created_at).toLocaleString("th-TH")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={processingId === user.id}
                      onClick={() => handleApproveUser(user.id)}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-2xs"
                    >
                      {processingId === user.id ? "กำลังบันทึก..." : "✓ อนุมัติเข้าใช้งาน"}
                    </button>
                    <button
                      type="button"
                      disabled={processingId === user.id}
                      onClick={() => handleRejectUser(user.id, user.email)}
                      className="bg-white hover:bg-red-50 border border-[#E8DFD8] hover:border-red-200 text-red-600 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all"
                    >
                      ✕ ปฏิเสธ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl p-6 shadow-sm border border-[#EFE8E2]">
          <div className="flex items-center justify-between pb-3 border-b border-[#F7F2EE] mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
              <h2 className="text-base font-bold text-[#3A2D28]">
                สมาชิกที่อนุมัติแล้ว ({approvedUsers.length})
              </h2>
            </div>
          </div>

          <div className="space-y-2.5">
            {approvedUsers.map((user) => (
              <div
                key={user.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FAF7F5] border border-[#EFE8E2]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-[#3A2D28]">
                      {user.full_name || "ไม่ระบุชื่อ"}
                    </p>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                        user.role === "admin"
                          ? "bg-[#8C5E48] text-white"
                          : "bg-[#E8DFD8] text-[#5C4F4D]"
                      }`}
                    >
                      {user.role}
                    </span>
                  </div>
                  <p className="text-xs text-[#8C7A78]">{user.email}</p>
                </div>

                {user.role !== "admin" && (
                  <button
                    type="button"
                    disabled={processingId === user.id}
                    onClick={() => handleRevokeUser(user.id)}
                    className="self-start sm:self-center text-xs text-[#8C7A78] hover:text-red-600 hover:underline cursor-pointer"
                  >
                    ระงับสิทธิ์ชั่วคราว
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}