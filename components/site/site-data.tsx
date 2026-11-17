"use client";

import { createContext, useContext } from "react";
import { DEFAULT_CONTACT, type ContactInfo } from "@/lib/settings/schema";

/*
 * Contact details for client components (header, forms, popup, map…).
 * The root layout reads them from Admin → Site settings and passes them in;
 * server components call getContact() from lib/settings directly.
 */
const ContactContext = createContext<ContactInfo>(DEFAULT_CONTACT);

export function SiteDataProvider({ contact, children }: { contact: ContactInfo; children: React.ReactNode }) {
  return <ContactContext.Provider value={contact}>{children}</ContactContext.Provider>;
}

export const useContact = () => useContext(ContactContext);
