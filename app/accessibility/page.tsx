"use client";

import Link from "next/link";
import { Button, Card, Typography, Space, Divider, Row, Col } from "antd";
import { useLanguage } from "@/components/provider/language_provider";

const { Title, Paragraph, Text } = Typography;

export default function AccessibilityPage() {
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
            Accessibility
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
            Making our platform accessible to everyone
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
            We are committed to ensuring that our platform is accessible to all users, regardless of their abilities or disabilities.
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
            1. Commitment to Accessibility
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We believe that digital accessibility is essential to ensuring equal access to information and services for all people. We are dedicated to making our platform compliant with the Web Content Accessibility Guidelines (WCAG) 2.1 at level AA.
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
            2. Keyboard Navigation
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            Our platform is designed to be fully navigable using keyboard controls. All interactive elements can be accessed and activated using the Tab key and Enter key.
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
            3. Screen Reader Support
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            All content on our platform is designed to work with screen readers such as NVDA, JAWS, and VoiceOver. We use proper semantic HTML markup and ARIA labels to ensure content is properly announced to assistive technologies.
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
            4. Visual Accessibility
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We ensure:
          </Paragraph>
          <ul style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            <li>Sufficient color contrast between text and background (minimum 4.5:1 for normal text)</li>
            <li>Resizable text without loss of functionality</li>
            <li>No content that flashes more than three times per second</li>
            <li>Clear and consistent visual design</li>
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
            5. Alternative Text
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            All images on our platform include descriptive alternative text (alt text) so that users with visual impairments can understand the content and purpose of images.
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
            6. Mobile Accessibility
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            Our platform is fully responsive and works well on mobile devices with various screen sizes. Touch targets are adequately sized for easy interaction, and content is readable without zooming.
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
            7. Language and Clarity
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We use clear and simple language throughout our platform. Content is organized with descriptive headings, lists, and short paragraphs to make it easy to understand and navigate.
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
            8. Forms and Input
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            All form fields are properly labeled, error messages are clear and descriptive, and users receive helpful guidance when completing forms. We support both keyboard and voice input methods.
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
            9. Supported Assistive Technologies
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            We test and support:
          </Paragraph>
          <ul style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            <li>Screen readers (NVDA, JAWS, VoiceOver)</li>
            <li>Speech recognition software</li>
            <li>Switch controls and other adaptive devices</li>
            <li>Magnification software</li>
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
            10. Feedback and Support
          </Title>
          <Paragraph style={{ fontSize: 14, lineHeight: 1.8, color: "rgba(0,0,0,0.75)" }}>
            If you encounter any accessibility issues or have suggestions for improvement, please contact us at:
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
