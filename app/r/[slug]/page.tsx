"use client";

import { useParams } from "next/navigation";
import { PublicJoinScreen } from "@/components/public-join-screen";

export default function PublicJoinPage() {
  const params = useParams();
  return <PublicJoinScreen slug={String(params.slug ?? "")} />;
}
