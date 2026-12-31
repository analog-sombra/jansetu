"use client";

import Link from "next/link";
import { Button, Card, Divider, Typography } from "antd";
import type { ReactNode } from "react";

const { Title, Paragraph, Text } = Typography;

const sections: Array<{
  title: string;
  accent: "blue" | "orange" | "green";
  content: ReactNode;
}> = [
  {
    title: "1. Information We Collect",
    accent: "blue",
    content: (
      <>
        <p>We collect information you provide directly to us, such as:</p>
        <ul>
          <li>Name, email address, and phone number</li>
          <li>Complaint details and attachments</li>
          <li>Address and demographic information</li>
          <li>Device information and usage patterns</li>
        </ul>
      </>
    ),
  },
  {
    title: "2. How We Use Your Information",
    accent: "orange",
    content: (
      <>
        <p>Your information is used to:</p>
        <ul>
          <li>Process and resolve your complaints</li>
          <li>Communicate with you about your complaint status</li>
          <li>Improve our services and platform</li>
          <li>Comply with legal and regulatory requirements</li>
        </ul>
      </>
    ),
  },
  {
    title: "3. Data Security",
    accent: "green",
    content: (
      <>
        <p>
          We implement robust security measures to protect your personal
          information from unauthorized access, alteration, or disclosure. This
          includes:
        </p>
        <ul>
          <li>Encryption of data in transit and at rest</li>
          <li>Secure authentication mechanisms</li>
          <li>Regular security audits and updates</li>
          <li>Access controls and monitoring</li>
        </ul>
      </>
    ),
  },
  {
    title: "4. Data Retention",
    accent: "blue",
    content: (
      <p>
        We retain your personal information for as long as necessary to provide
        our services and comply with legal obligations. Once your complaint is
        resolved and all retention periods have elapsed, we securely delete your
        data.
      </p>
    ),
  },
  {
    title: "5. Your Rights",
    accent: "orange",
    content: (
      <>
        <p>You have the right to:</p>
        <ul>
          <li>Access your personal information</li>
          <li>Request correction of inaccurate data</li>
          <li>Request deletion of your data</li>
          <li>Opt-out of communications</li>
        </ul>
      </>
    ),
  },
  {
    title: "6. Contact Us",
    accent: "green",
    content: (
      <>
        <p>
          If you have any privacy concerns or questions about this policy,
          please contact us at:
        </p>
        <dl className="mt-3">
          <dt className="mb-1 font-semibold">Email:</dt>
          <dd>sevamesirsa@gmail.com</dd>
          <dt className="mb-1 mt-2 font-semibold">Phone:</dt>
          <dd>9654333549</dd>
        </dl>
      </>
    ),
  },
];

const accentClasses = {
  blue: { border: "border-l-[#1a3c6e]", text: "text-[#1a3c6e]" },
  orange: { border: "border-l-[#e07b00]", text: "text-[#e07b00]" },
  green: { border: "border-l-[#2e7d32]", text: "text-[#2e7d32]" },
};

export default function PrivacyPolicyPage() {
  return (
    <div>
      <section className="relative mb-7 overflow-hidden rounded-lg bg-[linear-gradient(135deg,#12294a_0%,#1a3c6e_60%,#1f4d8a_100%)] px-9 py-10">
        <div className="absolute inset-y-0 right-0 w-2 bg-[linear-gradient(to_bottom,#FF9933_33.33%,#ffffff_33.33%,#ffffff_66.66%,#138808_66.66%)]" />
        <div className="max-w-170">
          <Title
            level={1}
            className="mb-1.5! font-black! leading-[1.1]! tracking-wider! text-white!"
          >
            Privacy Policy
          </Title>
          <Title
            level={4}
            className="mb-3.5! mt-0! font-normal! tracking-[0.02em]! text-white/80!"
          >
            Your privacy is important to us
          </Title>
          <Paragraph className="mb-7! max-w-140 text-sm! leading-[1.7]! text-white/75!">
            Learn how we collect, use, and protect your personal information
            when you use our platform.
          </Paragraph>
          <Link href="/">
            <Button
              size="large"
              className="h-11.5! border-[#FF9933]! bg-[#FF9933]! px-7! text-[15px]! font-bold! text-white!"
            >
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-225">
        {sections.map(({ title, accent, content }) => (
          <Card
            key={title}
            className={`mb-5 rounded-md border-l-4 ${accentClasses[accent].border}`}
          >
            <Title
              level={3}
              className={`mt-0! ${accentClasses[accent].text}`}
            >
              {title}
            </Title>
            <div className="text-sm leading-[1.8] text-black/75 [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-10">
              {content}
            </div>
          </Card>
        ))}

        <Divider />
        <div className="mt-7 rounded-lg bg-[#1a3c6e]/8 p-6 text-center">
          <Text className="text-[13px]! text-black/65!">
            Last updated: December 2024
          </Text>
        </div>
      </div>
    </div>
  );
}
