"use client";

import Link from "next/link";
import { Button, Card, Typography, Space, Divider } from "antd";
import { useLanguage } from "@/components/provider/language_provider";

const { Title, Paragraph, Text } = Typography;

export default function DisclaimerPage() {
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
            Disclaimer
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
            Important information about using this platform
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
            Please read this disclaimer carefully before using our services. Your continued use of this platform indicates your acceptance of these terms.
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
            1. No Warranty
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            This platform and all services are provided "as is" without any warranty, express or implied. We do not warrant that the services will be uninterrupted, error-free, or meet your specific requirements.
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
            2. Limitation of Liability
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            In no event shall we be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the services, even if we have been advised of the possibility of such damages.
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
            3. User Responsibility
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account.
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
            4. Accuracy of Information
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            While we strive to provide accurate information, we do not guarantee the accuracy, completeness, or timeliness of any content on this platform. Users should verify information independently before taking any action based on it.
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
            5. External Links
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            This platform may contain links to external websites. We are not responsible for the content, accuracy, or practices of these external sites. Your use of external links is at your own risk and subject to their terms and conditions.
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
            6. Availability
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We may suspend or discontinue the services at any time, with or without notice. We shall not be liable for any damages resulting from such suspension or discontinuation.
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
            7. Changes to Disclaimer
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We reserve the right to modify this disclaimer at any time. Changes will be effective immediately upon posting to the platform. Your continued use of the services following any changes constitutes your acceptance of the new disclaimer.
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
