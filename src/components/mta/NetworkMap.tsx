"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, TrendingUp } from "lucide-react";
import { fetchNetworkLeads } from "@/lib/data";

const PROVINCES = [
  { name: "KwaZulu-Natal", code: "KZN", home: true },
  { name: "Gauteng", code: "GP" },
  { name: "Western Cape", code: "WC" },
  { name: "Eastern Cape", code: "EC" },
  { name: "Free State", code: "FS" },
  { name: "Mpumalanga", code: "MP" },
  { name: "Limpopo", code: "LP" },
  { name: "North West", code: "NW" },
  { name: "Northern Cape", code: "NC" },
];

interface Props {
  provinceCounts: Record<string, number>;
  total: number;
}

export function NetworkMap({ provinceCounts, total }: Props) {
  const max = Math.max(1, ...Object.values(provinceCounts));

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {PROVINCES.map((p, idx) => {
        const count = provinceCounts[p.name] ?? (p.home ? 8 : 0);
        const intensity = p.home ? 1 : Math.min(count / max, 1);
        return (
          <motion.div
            key={p.code}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: idx * 0.04, duration: 0.4 }}
            className="relative overflow-hidden rounded-xl border border-mta-blue/15 bg-white p-4"
            style={{ boxShadow: "0 1px 0 rgba(0,0,0,0.02)" }}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[0.65rem] font-bold tracking-widest text-mta-blue/60">
                    {p.code}
                  </span>
                  {p.home && (
                    <span className="rounded-full bg-mta-red/10 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider text-mta-red">
                      Home base
                    </span>
                  )}
                </div>
                <h4 className="mt-1 text-sm font-semibold text-foreground">
                  {p.name}
                </h4>
              </div>
              <MapPin
                className={`size-5 ${p.home ? "text-mta-red" : "text-mta-blue/70"}`}
                strokeWidth={1.6}
              />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <div className="text-2xl font-bold text-mta-blue-deep">
                  {count}
                </div>
                <div className="text-[0.7rem] text-muted-foreground">
                  {count === 1 ? "enquiry" : "enquiries"}
                </div>
              </div>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-mta-blue/10">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: `${intensity * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 + 0.2, duration: 0.6 }}
                  className="h-full rounded-full"
                  style={{
                    background: p.home
                      ? "var(--mta-red)"
                      : "linear-gradient(90deg, var(--mta-blue), var(--mta-blue-deep))",
                  }}
                />
              </div>
            </div>
          </motion.div>
        );
      })}

      <div className="sm:col-span-2 lg:col-span-3 mt-1 flex items-center gap-3 rounded-xl bg-mta-blue-deep p-4 text-white">
        <TrendingUp className="size-5 text-mta-gold shrink-0" />
        <p className="text-sm">
          <span className="font-semibold text-mta-gold">{total} families</span>{" "}
          have reached out from outside KwaZulu-Natal this term — the network
          effect means a parent in Limpopo can find Midlands Tutoring Academy
          as easily as a neighbour in Pietermaritzburg.
        </p>
      </div>
    </div>
  );
}

// Live version — fetches from client-side data manager (works on any host)
export function NetworkMapLive() {
  const [data, setData] = useState<{ provinceCounts: Record<string, number>; total: number } | null>(null);

  useEffect(() => {
    fetchNetworkLeads()
      .then((d) => setData({ provinceCounts: d.provinceCounts ?? {}, total: d.total ?? 0 }))
      .catch(() => setData({ provinceCounts: {}, total: 0 }));
  }, []);

  if (!data) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-mta-blue/10" />
        ))}
      </div>
    );
  }
  return <NetworkMap provinceCounts={data.provinceCounts} total={data.total} />;
}
