"use client";

import Link from "next/link";
import { Button, Card, Col, Row, Typography, Space, Divider } from "antd";
import { useLanguage } from "@/components/provider/language_provider";

const { Title, Paragraph, Text } = Typography;

export default function BusinessInfoPage() {
  const { t } = useLanguage();

  const businessPoints = [
    {
      icon: "🎯",
      title: t("business.mission.title"),
      desc: t("business.mission.desc"),
      borderClass: "border-l-[#1a3c6e]",
    },
    {
      icon: "👁️",
      title: t("business.vision.title"),
      desc: t("business.vision.desc"),
      borderClass: "border-l-[#e07b00]",
    },
    {
      icon: "💼",
      title: t("business.values.title"),
      desc: t("business.values.desc"),
      borderClass: "border-l-[#2e7d32]",
    },
  ];

  const benefits = [
    {
      label: t("business.benefit.citizens.title"),
      desc: t("business.benefit.citizens.desc"),
      borderClass: "border-t-[#2e7d32]",
      textClass: "!text-[#2e7d32]",
      icon: "👥",
    },
    {
      label: t("business.benefit.admin.title"),
      desc: t("business.benefit.admin.desc"),
      borderClass: "border-t-[#1a3c6e]",
      textClass: "!text-[#1a3c6e]",
      icon: "⚙️",
    },
    {
      label: t("business.benefit.govt.title"),
      desc: t("business.benefit.govt.desc"),
      borderClass: "border-t-[#e07b00]",
      textClass: "!text-[#e07b00]",
      icon: "🏛️",
    },
  ];

  const features = [
    t("business.feature.digital"),
    t("business.feature.transparent"),
    t("business.feature.accountable"),
    t("business.feature.timeBound"),
    t("business.feature.efficient"),
    t("business.feature.inclusive"),
  ];

  return (
    <div>
      {/* Hero Section */}
      <div className="relative mb-7 overflow-hidden rounded-lg bg-[linear-gradient(135deg,#12294a_0%,#1a3c6e_60%,#1f4d8a_100%)] px-9 py-10">
        {/* Tricolor side accent */}
        <div className="absolute inset-y-0 right-0 w-2 bg-[linear-gradient(to_bottom,#FF9933_33.33%,#ffffff_33.33%,#ffffff_66.66%,#138808_66.66%)]" />
        <div className="max-w-170">
          <Title
            level={1}
            className="mb-1.5! font-black! leading-[1.1]! text-white! tracking-wider"
          >
            {t("business.pageTitle")}
          </Title>
          <Title
            level={4}
            className="mb-3.5! mt-0! font-normal! text-white/82! tracking-[0.02em]"
          >
            {t("business.pageSubtitle")}
          </Title>

          <Paragraph className="mb-7! max-w-140 text-sm leading-[1.7]! text-white/78!">
            {t("business.pageDescription")}
          </Paragraph>
          <Space size="middle" wrap>
            <Link href="/">
              <Button
                size="large"
                className="h-11.5! border-[#FF9933]! bg-[#FF9933]! px-7! text-[15px] font-bold! text-white!"
              >
                {t("business.backHome")}
              </Button>
            </Link>
          </Space>
        </div>
      </div>

      {/* Mission, Vision, Values */}
      <Row gutter={[16, 16]} className="mb-8">
        {businessPoints.map((item) => (
          <Col xs={24} md={8} key={item.title}>
            <Card
              size="small"
              className={`h-full rounded-md border-l-4 ${item.borderClass}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-[22px]">{item.icon}</span>
                <div>
                  <Text strong className="mb-1 block text-[#1a3c6e]!">
                    {item.title}
                  </Text>
                  <Text type="secondary" className="text-[13px]">
                    {item.desc}
                  </Text>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Divider />

      {/* Benefits Section */}
      <div className="mb-7">
        <div className="mb-4 flex items-center gap-3">
          <div className="h-6 w-1 rounded-sm bg-[#FF9933]" />
          <Title level={4} className="m-0! text-[#1a3c6e]! tracking-[0.02em]">
            {t("business.benefitsTitle")}
          </Title>
        </div>
      </div>

      <Row gutter={[16, 16]} className="mb-8">
        {benefits.map((item) => (
          <Col xs={24} md={8} key={item.label}>
            <Card
              size="small"
              className={`h-full rounded-md border-t-4 ${item.borderClass}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl">{item.icon}</span>
                <div className="flex-1">
                  <Text strong className={`mb-1 block ${item.textClass}`}>
                    {item.label}
                  </Text>
                  <Text type="secondary" className="text-[13px]">
                    {item.desc}
                  </Text>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Divider />

      {/* Key Features */}
      <div className="mb-7">
        <div className="mb-4 flex items-center gap-3">
          <div className="h-6 w-1 rounded-sm bg-[#FF9933]" />
          <Title level={4} className="m-0! text-[#1a3c6e]! tracking-[0.02em]">
            {t("business.coreFeatures")}
          </Title>
        </div>
      </div>

      <Card className="mb-7 rounded-md border-l-4 border-l-[#1a3c6e]">
        <Row gutter={[16, 16]}>
          {features.map((feature, index) => (
            <Col xs={24} sm={12} key={index}>
              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF9933] text-sm font-bold text-white">
                  ✓
                </div>
                <Text className="text-sm leading-[1.6]">{feature}</Text>
              </div>
            </Col>
          ))}
        </Row>
      </Card>

      <Divider />

      {/* Contact Details Section */}
      <div className="mb-7">
        <div className="mb-4 flex items-center gap-3">
          <div className="h-6 w-1 rounded-sm bg-[#FF9933]" />
          <Title level={4} className="m-0! text-[#1a3c6e]! tracking-[0.02em]">
            {t("business.contactDetailsTitle")}
          </Title>
        </div>
      </div>

      <Row gutter={[16, 16]} className="mb-8">
        <Col xs={24} md={12}>
          <Card className="h-full rounded-md border-t-4 border-t-[#1a3c6e]">
            <div className="mb-4 flex gap-3">
              <span className="text-2xl">🏢</span>
              <div>
                <Text strong className="mb-1 block text-[#1a3c6e]!">
                  Organization
                </Text>
                <Text className="text-sm">Seva me Sirsa</Text>
              </div>
            </div>

            <div className="mb-4 flex gap-3">
              <span className="text-2xl">📍</span>
              <div>
                <Text strong className="mb-1 block text-[#1a3c6e]!">
                  Address
                </Text>
                <Text className="text-sm">
                  J Block (J7), Main Market, near Phullwalla Gully, Rajouri
                  Garden, New Delhi.
                </Text>
              </div>
            </div>

            <div className="flex gap-3">
              <span className="text-2xl">📮</span>
              <div>
                <Text strong className="mb-1 block text-[#1a3c6e]!">
                  Pincode
                </Text>
                <Text className="text-sm">110027</Text>
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} md={12}>
          <Card className="h-full rounded-md border-t-4 border-t-[#e07b00]">
            <div className="mb-4 flex gap-3">
              <span className="text-2xl">📞</span>
              <div>
                <Text strong className="mb-1 block text-[#e07b00]!">
                  Contact Number
                </Text>
                <Text className="text-sm">9654333549</Text>
              </div>
            </div>

            <div className="mb-4 flex gap-3">
              <span className="text-2xl">✉️</span>
              <div>
                <Text strong className="mb-1 block text-[#e07b00]!">
                  Email
                </Text>
                <Text className="text-sm"> sevamesirsa@gmail.com</Text>
              </div>
            </div>
          </Card>
        </Col>
      </Row>
      <Divider />

      {/* CTA Section */}
      <div className="rounded-lg bg-[#1a3c6e]/8 px-6 py-8 text-center">
        <Title level={3} className="mb-3! text-[#1a3c6e]!">
          {t("business.ctaTitle")}
        </Title>
        <Paragraph className="mx-auto mb-6! max-w-150 text-black/65!">
          {t("business.ctaDescription")}
        </Paragraph>
        <Space size="middle" wrap className="justify-center">
          <Link href="/login">
            <Button
              size="large"
              className="border-[#FF9933]! bg-[#FF9933]! px-7! font-bold! text-white!"
            >
              {t("business.ctaButton")}
            </Button>
          </Link>
        </Space>
      </div>
    </div>
  );
}
