export interface AudienceSection {
  title: string;
  body: string;
}

export interface Audience {
  slug: "universities" | "students" | "brands" | "recovery-partners";
  eyebrow: string;
  label: string;
  title: string;
  intro: string;
  extra?: string;
  involved?: string[];
  sections?: AudienceSection[];
  tags?: string[];
  note?: string;
}

export const CONTACT_EMAIL = "smksxcvi@gmail.com";
export const CONTACT_MAILTO =
  "mailto:smksxcvi@gmail.com?subject=Campus%20Rewards%20SA%20%7C%20Partnership%20Enquiry";

export const PILLARS = [
  {
    title: "Participation",
    body: "Encourage consistent use through accessible collection points and meaningful incentives.",
  },
  {
    title: "Material recovery",
    body: "Connect collected materials with appropriate downstream recovery pathways.",
  },
  {
    title: "Visibility",
    body: "Help institutions understand participation, collection activity and recovery.",
  },
];

export const STEPS = [
  { title: "Recycle", body: "Participants deposit eligible materials at designated collection points." },
  { title: "Verify", body: "Activity and quantities are recorded using a selected verification method." },
  { title: "Reward", body: "Participants receive applicable incentives based on verified activity." },
  { title: "Recover", body: "Materials move into appropriate recycling or upcycling pathways." },
  { title: "Measure", body: "Recorded activity can inform institutional reporting and programme insights." },
];

export const DATA_PILLARS = [
  {
    title: "Participation",
    body: "Participation trends, repeat activity, collection by location and engagement patterns.",
  },
  {
    title: "Materials",
    body: "Material categories, recorded quantities, transfer records and recovery status.",
  },
  {
    title: "Programme performance",
    body: "Verification records, rewards activity and indicators for institutional reporting.",
  },
];

export const AUDIENCES = [
  {
    slug: "universities",
    title: "Institutions",
    body: "Host programmes, facilitate participation and use institutional reporting.",
  },
  {
    slug: "students",
    title: "Participants",
    body: "Students, staff and eligible users take part and receive applicable incentives.",
  },
  {
    slug: "brands",
    title: "Sponsors and brands",
    body: "Support rewards, campaigns and programme implementation.",
  },
  {
    slug: "recovery-partners",
    title: "Recovery partners",
    body: "Recyclers, buy-back centres and upcyclers support material recovery.",
  },
] as const;

export const STATUS_ROWS = [
  { label: "Business model", value: "In development" },
  { label: "Software and verification", value: "In development" },
  { label: "Rewards mechanism", value: "In development" },
  { label: "Material recovery partnerships", value: "Being explored" },
  { label: "Initial university pilot", value: "Proposed" },
];

export const AUDIENCE_CONTENT: Record<Audience["slug"], Audience> = {
  universities: {
    slug: "universities",
    eyebrow: "Primary audience",
    label: "For universities & institutions",
    title: "Coordinated recycling, recovery and impact data.",
    intro:
      "Campus Rewards is being designed as a practical service — coordinating participation, material recovery and useful data to help universities implement and assess their sustainability programmes.",
    involved: ["Universities & Institutions", "Technology & Data"],
    sections: [
      {
        title: "A developing service model",
        body: "Over time this could be supported by institutional service fees, sponsored campaigns, recovery partnerships and future data and reporting services.",
      },
      {
        title: "Aligned with shared development priorities",
        body: "Campus Rewards SA is being developed to support practical action toward South Africa's National Development Plan 2030, the African Union's Agenda 2063 and the UN Sustainable Development Goals — particularly responsible consumption and production, decent work, sustainable communities, climate action and partnerships. This reflects alignment of intent, not affiliation or endorsement.",
      },
    ],
    tags: ["NDP 2030", "Agenda 2063", "SDGs 11, 12, 13 & 17"],
  },
  students: {
    slug: "students",
    eyebrow: "For students",
    label: "For students",
    title: "A reason to keep coming back.",
    intro:
      "Deposit eligible material. The activity is verified, not just seen. The reward gives you a reason to return — and your recycling becomes part of something the campus can actually measure.",
    extra:
      "This is being designed for campus life — residences, faculties, societies and everyday routines. We are working towards a proposed initial pilot at the University of Pretoria to test how the loop works in practice.",
  },
  brands: {
    slug: "brands",
    eyebrow: "For brands & strategic partners",
    label: "For brands & strategic partners",
    title: "Sponsor rewards and measurable campaigns.",
    intro:
      "Everyday recycling generates participation, attention and material. Brands and strategic partners could sponsor rewards, run campaigns with campus audiences and support recovery — with participation and impact data to show for it.",
    involved: [
      "FMCG & Consumer Brands",
      "Retail",
      "Marketing & Communications",
      "ESG & Sustainability Teams",
      "Foundations & Grant-Makers",
      "Sponsors & Strategic Partners",
    ],
  },
  "recovery-partners": {
    slug: "recovery-partners",
    eyebrow: "For recovery partners",
    label: "For recovery partners",
    title: "Material moves into recycling or upcycling pathways.",
    intro:
      "Verified campus recycling needs somewhere to go. Recovered material could flow to recyclers and upcyclers, supported by waste and logistics partners and producer responsibility schemes — with technology and data partners completing the loop.",
    involved: [
      "Recyclers",
      "Upcyclers",
      "Waste & Logistics",
      "EPR / Producer Responsibility",
      "Technology & Data",
    ],
  },
};
