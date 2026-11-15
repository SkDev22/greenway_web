// Sample data for the staff console. Replace with a database query.

export type InquiryStatus = "New" | "Contacted" | "In progress" | "Closed";

export type Inquiry = {
  ref: string;
  name: string;
  source: "Contact" | "Eligibility" | "Booking" | "IELTS";
  service: string;
  method: "WhatsApp" | "Call" | "Email";
  received: string;
  status: InquiryStatus;
};

export const sampleInquiries: Inquiry[] = [
  { name: "Nimali P.", ref: "GVC-1042", source: "Eligibility", service: "Student Visa · Australia", method: "WhatsApp", received: "Today, 9:12 AM", status: "New" },
  { name: "Kasun J.", ref: "GVC-1041", source: "Booking", service: "Guardian Visa", method: "Call", received: "Today, 8:40 AM", status: "New" },
  { name: "Fathima R.", ref: "GVC-1040", source: "IELTS", service: "IELTS — Weekend batch", method: "WhatsApp", received: "Yesterday", status: "Contacted" },
  { name: "Tharindu S.", ref: "GVC-1039", source: "Contact", service: "Migration & PR", method: "Email", received: "Yesterday", status: "In progress" },
  { name: "Ayesha M.", ref: "GVC-1038", source: "Eligibility", service: "Student Visa · Japan", method: "WhatsApp", received: "12 Nov", status: "Contacted" },
  { name: "Ruwan D.", ref: "GVC-1037", source: "Booking", service: "Visitor Visa · UK", method: "Call", received: "12 Nov", status: "In progress" },
  { name: "Priya K.", ref: "GVC-1036", source: "Contact", service: "Schooling Visa", method: "WhatsApp", received: "11 Nov", status: "Closed" },
  { name: "Dilan W.", ref: "GVC-1035", source: "IELTS", service: "IELTS — Weekday batch", method: "Call", received: "10 Nov", status: "New" },
];
