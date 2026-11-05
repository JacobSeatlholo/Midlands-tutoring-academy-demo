"use client";

import { Logo } from "./Logo";
import { MapPin, Mail, Phone, Facebook, Instagram, Youtube } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto bg-mta-blue-deep text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo size={56} textClassName="text-white" className="[&_div:first-child]:text-white" />
          <p className="mt-4 text-sm text-white/70 max-w-md">
            Maths tuition led by Mr. Ashiq in the Midlands of KwaZulu-Natal —
            helping South African families from Grade R to Grade 12 succeed in
            mathematics, in person and online.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a
              href="#"
              aria-label="Facebook"
              className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-mta-red transition-colors"
            >
              <Facebook className="size-4" />
            </a>
            <a
              href="#"
              aria-label="Instagram"
              className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-mta-red transition-colors"
            >
              <Instagram className="size-4" />
            </a>
            <a
              href="#"
              aria-label="YouTube"
              className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-mta-red transition-colors"
            >
              <Youtube className="size-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-mta-gold">
            Find Us
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-white/75">
            <li className="flex items-start gap-2">
              <MapPin className="size-4 mt-0.5 text-mta-gold shrink-0" />
              <span>
                Midlands Centre
                <br />
                Pietermaritzburg, KZN
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="size-4 text-mta-gold shrink-0" />
              <a href="tel:+27835550188" className="hover:text-white">
                +27 83 555 0188
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="size-4 text-mta-gold shrink-0" />
              <a href="mailto:hello@midlands.co.za" className="hover:text-white">
                hello@midlands.co.za
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-mta-gold">
            Quick Links
          </h3>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            <li><a href="#about" className="hover:text-white">About Mr. Ashiq</a></li>
            <li><a href="#programs" className="hover:text-white">Programs & Grades</a></li>
            <li><a href="#network" className="hover:text-white">Our Network Reach</a></li>
            <li><a href="#testimonials" className="hover:text-white">Parent Stories</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p className="text-white/60">
            © {new Date().getFullYear()} Midlands Tutoring Academy. All rights reserved.
          </p>
          <p className="text-white/60">
            Built by <span className="font-semibold text-mta-gold">Business Hustle</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
