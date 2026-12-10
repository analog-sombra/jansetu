"use client";

import Link from "next/link";
import { Button, Card, Typography, Space, Divider } from "antd";
import { useLanguage } from "@/components/provider/language_provider";

const { Title, Paragraph, Text } = Typography;

export default function PrivacyPolicyPage() {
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
            Privacy Policy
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
            Your privacy is important to us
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
            Learn how we collect, use, and protect your personal information when you use our platform.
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
            1. Information We Collect
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We collect information you provide directly to us, such as:
          </Paragraph>
          <ul style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            <li>Name, email address, and phone number</li>
            <li>Complaint details and attachments</li>
            <li>Address and demographic information</li>
            <li>Device information and usage patterns</li>
          </ul>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #e07b00`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#e07b00", marginTop: 0 }}>
            2. How We Use Your Information
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            Your information is used to:
          </Paragraph>
          <ul style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            <li>Process and resolve your complaints</li>
            <li>Communicate with you about your complaint status</li>
            <li>Improve our services and platform</li>
            <li>Comply with legal and regulatory requirements</li>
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
            3. Data Security
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We implement robust security measures to protect your personal information from unauthorized access, alteration, or disclosure. This includes:
          </Paragraph>
          <ul style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            <li>Encryption of data in transit and at rest</li>
            <li>Secure authentication mechanisms</li>
            <li>Regular security audits and updates</li>
            <li>Access controls and monitoring</li>
          </ul>
        </Card>

        <Card
          style={{
            borderLeft: `4px solid #1a3c6e`,
            borderRadius: 6,
            marginBottom: 20,
          }}
        >
          <Title level={3} style={{ color: "#1a3c6e", marginTop: 0 }}>
            4. Data Retention
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We retain your personal information for as long as necessary to provide our services and comply with legal obligations. Once your complaint is resolved and all retention periods have elapsed, we securely delete your data.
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
            5. Your Rights
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            You have the right to:
          </Paragraph>
          <ul style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            <li>Access your personal information</li>
            <li>Request correction of inaccurate data</li>
            <li>Request deletion of your data</li>
            <li>Opt-out of communications</li>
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
            6. Contact Us
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            If you have any privacy concerns or questions about this policy, please contact us at:
          </Paragraph>
          <div style={{ marginTop: 12 }}>
            <Text strong style={{ display: "block", marginBottom: 4 }}>Email:</Text>
            <Text style={{ fontSize: 14 }}>mudassir.chouhan@gmail.com</Text>
            <Text strong style={{ display: "block", marginBottom: 4, marginTop: 8 }}>Phone:</Text>
            <Text style={{ fontSize: 14 }}>7666664535</Text>
          </div>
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
