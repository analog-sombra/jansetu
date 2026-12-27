"use client";

import Link from "next/link";
import { Button, Card, Col, Row, Typography, Space } from "antd";
import { useLanguage } from "@/components/provider/language_provider";
import Image from "next/image";

const { Title, Paragraph, Text } = Typography;

export default function HomePage() {
  const { t } = useLanguage();

  const services = [
    {
      icon: "🛤️",
      title: t("home.service.road.title"),
      desc: t("home.service.road.desc"),
    },
    {
      icon: "💧",
      title: t("home.service.water.title"),
      desc: t("home.service.water.desc"),
    },
    {
      icon: "⚡",
      title: t("home.service.power.title"),
      desc: t("home.service.power.desc"),
    },
    {
      icon: "🗑️",
      title: t("home.service.sanitation.title"),
      desc: t("home.service.sanitation.desc"),
    },
    {
      icon: "🏥",
      title: t("home.service.health.title"),
      desc: t("home.service.health.desc"),
    },
    {
      icon: "🛡️",
      title: t("home.service.safety.title"),
      desc: t("home.service.safety.desc"),
    },
  ];

  const features = [
    {
      label: t("home.feature.portal.title"),
      desc: t("home.feature.portal.desc"),
      borderClass: "border-l-[#1a3c6e]!",
      textClass: "text-[#1a3c6e]!",
      icon: "🌐",
    },
    {
      label: t("home.feature.secure.title"),
      desc: t("home.feature.secure.desc"),
      borderClass: "border-l-[#e07b00]!",
      textClass: "text-[#e07b00]!",
      icon: "🔐",
    },
    {
      label: t("home.feature.tracking.title"),
      desc: t("home.feature.tracking.desc"),
      borderClass: "border-l-[#2e7d32]!",
      textClass: "text-[#2e7d32]!",
      icon: "📊",
    },
  ];

  return (
    <div>
      <div className="relative mb-7 overflow-hidden rounded-lg bg-[linear-gradient(135deg,#12294a_0%,#1a3c6e_60%,#1f4d8a_100%)] px-9 py-10">
        <div className="absolute inset-y-0 right-0 w-2 bg-[linear-gradient(to_bottom,#FF9933_33.33%,#ffffff_33.33%,#ffffff_66.66%,#138808_66.66%)]" />
        <div className="max-w-170">
          <Title
            level={1}
            className="mb-1.5! font-black! leading-[1.1]! text-white! tracking-wider!"
          >
            {t("home.title")}
          </Title>
          <Title
            level={4}
            className="mb-3.5! mt-0! font-normal! text-white/82! tracking-[0.02em]!"
          >
            {t("home.subtitle")}
          </Title>
          <Paragraph className="mb-7! max-w-140! text-sm! leading-[1.7]! text-white/78!">
            {t("home.description")}
          </Paragraph>
          <Space size="middle" wrap>
            <Link href="/login">
              <Button
                size="large"
                className="h-11.5! border-[#FF9933]! bg-[#FF9933]! px-7! text-[15px]! font-bold! text-white!"
              >
                {t("home.loginCta")}
              </Button>
            </Link>
          </Space>
        </div>

        <div className="absolute bottom-0 right-0 m-5 box-border hidden h-[90%] w-[clamp(20%,10vw,50%)] md:block">
          <Image
            fill
            alt="profile"
            src="/image/profile.jpeg"
            className="object-cover object-center"
          />
        </div>
      </div>

      <Row gutter={[16, 16]} className="mb-8!">
        {features.map((item) => (
          <Col xs={24} md={8} key={item.label}>
            <Card
              size="small"
              className={`h-full! rounded-md! border-l-4! ${item.borderClass}`}
            >
              <div className="flex items-start gap-3">
                <span className="text-[22px]">{item.icon}</span>
                <div>
                  <Text strong className={`mb-1! block! ${item.textClass}`}>
                    {item.label}
                  </Text>
                  <Text type="secondary" className="text-[13px]!">
                    {item.desc}
                  </Text>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <div className="mb-4!">
        <div className="mb-4! flex items-center gap-3">
          <div className="h-6 w-1 rounded-sm bg-[#FF9933]" />
          <Title
            level={4}
            className="m-0! text-[#1a3c6e]! tracking-[0.02em]!"
          >
            {t("home.grievanceCategories")}
          </Title>
        </div>
      </div>

      <Row gutter={[16, 16]} className="mb-7!">
        {services.map((service) => (
          <Col xs={24} sm={12} lg={8} key={service.title}>
            <Link href="/login" className="block h-full!">
              <Card
                hoverable
                size="small"
                className="h-full! rounded-md! [&_.ant-card-body]:flex! [&_.ant-card-body]:items-start! [&_.ant-card-body]:gap-3.5!"
              >
                <span className="shrink-0 text-[26px]">{service.icon}</span>
                <div>
                  <Text strong className="mb-1! block! text-sm!">
                    {service.title}
                  </Text>
                  <Text type="secondary" className="text-xs! leading-normal!">
                    {service.desc}
                  </Text>
                </div>
              </Card>
            </Link>
          </Col>
        ))}
      </Row>
    </div>
  );
}
