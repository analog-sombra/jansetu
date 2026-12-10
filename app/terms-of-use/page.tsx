"use client";

import Link from "next/link";
import { Button, Card, Typography, Space, Divider } from "antd";
import { useLanguage } from "@/components/provider/language_provider";

const { Title, Paragraph, Text } = Typography;

export default function TermsOfUsePage() {
  const { t } = useLanguage();

  return (
    <div>
      {/* Hero Section */}
      <div
        style={{
          background:
            "linear-gradient(135deg, #12294a 0%, #1a3c6e 60%, #1f4d8a 100%)",
          borderRadius: 8,
          padding: "40px 36px",
          marginBottom: 28,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Tricolor side accent */}
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 0,
            bottom: 0,
            width: 8,
            background:
              "linear-gradient(to bottom, #FF9933 33.33%, #ffffff 33.33%, #ffffff 66.66%, #138808 66.66%)",
          }}
        />
        <div style={{ maxWidth: 680 }}>
          <Title
            level={1}
            style={{
              color: "#ffffff",
              marginBottom: 6,
              fontWeight: 900,
              letterSpacing: "0.05em",
              lineHeight: 1.1,
            }}
          >
            Terms of Use
          </Title>
          <Title
            level={4}
            style={{
              color: "rgba(255,255,255,0.82)",
              marginTop: 0,
              fontWeight: 400,
              marginBottom: 14,
              letterSpacing: "0.02em",
            }}
          >
            Conditions and rules for using our platform
          </Title>

          <Paragraph
            style={{
              color: "rgba(255,255,255,0.78)",
              maxWidth: 560,
              marginBottom: 28,
              fontSize: 14,
              lineHeight: 1.7,
            }}
          >
            By accessing and using this platform, you agree to comply with these terms and conditions.
          </Paragraph>
          <Space size="middle" wrap>
            <Link href="/">
              <Button
                size="large"
                style={{
                  background: "#FF9933",
                  borderColor: "#FF9933",
                  color: "#fff",
                  fontWeight: 700,
                  height: 46,
                  paddingInline: 28,
                  fontSize: 15,
                }}
              >
                Back to Home
              </Button>
            </Link>
          </Space>
        </div>
      </div>

      {/* Content Section */}
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <Card
          style={{
            borderLeft: `4px solid #1a3c6e`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#1a3c6e", marginTop: 0 }}>
            1. Acceptance of Terms
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            By using this platform, you acknowledge that you have read, understood, and agree to be bound by these Terms of Use. If you do not agree with any part of these terms, you may not use the platform.
          </Paragraph>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #e07b00`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#e07b00", marginTop: 0 }}>
            2. Permitted Use
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            You may use this platform only for lawful purposes and in a way that does not infringe upon the rights of others or restrict their use and enjoyment. Prohibited behaviors include:
          </Paragraph>
          <ul style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            <li>Harassing, abusing, or threatening other users</li>
            <li>Posting false, misleading, or defamatory content</li>
            <li>Attempting to access or modify system data</li>
            <li>Transmitting viruses or malicious code</li>
            <li>Spamming or phishing activities</li>
          </ul>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #2e7d32`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#2e7d32", marginTop: 0 }}>
            3. User Accounts
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            You are responsible for maintaining the confidentiality of your account credentials. You agree to accept responsibility for all activities that occur under your account. You must notify us immediately of any unauthorized use of your account.
          </Paragraph>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #1a3c6e`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#1a3c6e", marginTop: 0 }}>
            4. Intellectual Property
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            All content on this platform, including but not limited to text, graphics, logos, images, and software, is the property of the platform or its content suppliers and is protected by international copyright laws. You may not reproduce, distribute, or transmit any content without our prior written permission.
          </Paragraph>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #e07b00`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#e07b00", marginTop: 0 }}>
            5. User Content
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            By submitting content (complaints, documents, attachments) to this platform, you grant us a non-exclusive, royalty-free license to use, store, and process your content for the purpose of providing our services and improving the platform.
          </Paragraph>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #2e7d32`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#2e7d32", marginTop: 0 }}>
            6. Limitation of Liability
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits or revenue, arising from your use of or inability to use the platform.
          </Paragraph>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #1a3c6e`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#1a3c6e", marginTop: 0 }}>
            7. Termination
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We reserve the right to terminate or suspend your account and access to the platform at any time, with or without cause, and without notice or liability. Upon termination, your right to use the platform will cease immediately.
          </Paragraph>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #e07b00`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#e07b00", marginTop: 0 }}>
            8. Changes to Terms
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We may modify these Terms of Use at any time. Changes will be effective immediately upon posting. Your continued use of the platform following any changes constitutes your acceptance of the new terms.
          </Paragraph>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #2e7d32`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#2e7d32", marginTop: 0 }}>
            9. Governing Law
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            These Terms of Use shall be governed by and construed in accordance with the laws of India, and you irrevocably submit to the exclusive jurisdiction of the courts located in New Delhi.
          </Paragraph>
        </Card>

        <Divider />

        <div
          style={{
            background: "rgba(26, 60, 110, 0.08)",
            borderRadius: 8,
            padding: "24px",
            textAlign: "center",
            marginTop: 28,
          }}
        >
          <Text style={{ color: "rgba(0,0,0,0.65)", fontSize: 13 }}>
            Last updated: December 2024
          </Text>
        </div>
      </div>
    </div>
  );
}
