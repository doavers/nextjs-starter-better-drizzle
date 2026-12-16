import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";

interface NewLoginAlertEmailProps {
  username: string;
  email: string;
  ipAddress: string;
  userAgent: string;
  time: string;
  notificationsUrl: string;
}

const NewLoginAlertEmail = (props: NewLoginAlertEmailProps) => {
  const { username, email, ipAddress, userAgent, time, notificationsUrl } = props;

  return (
    <Html lang="en" dir="ltr">
      <Tailwind>
        <Head />
        <Preview>New sign-in to your account from {ipAddress}</Preview>
        <Body className="bg-gray-100 py-[40px] font-sans">
          <Container className="mx-auto max-w-[600px] rounded-[8px] bg-white p-[40px] shadow-sm">
            <Section className="mb-[24px]">
              <Heading className="m-0 mb-[8px] text-[24px] font-bold text-gray-900">
                New sign-in to your account
              </Heading>
              <Text className="m-0 text-[16px] text-gray-600">Hello, {username}</Text>
            </Section>

            <Section className="mb-[24px]">
              <Text className="m-0 mb-[12px] text-[16px] leading-[24px] text-gray-700">
                Your account <strong>{email}</strong> was signed in from an IP address we have not seen before.
              </Text>
              <Text className="m-0 mb-[8px] text-[14px] leading-[20px] text-gray-700">
                <strong>IP address:</strong> {ipAddress}
              </Text>
              <Text className="m-0 mb-[8px] text-[14px] leading-[20px] text-gray-700">
                <strong>Device:</strong> {userAgent || "Unknown"}
              </Text>
              <Text className="m-0 text-[14px] leading-[20px] text-gray-700">
                <strong>Time:</strong> {time}
              </Text>
            </Section>

            <Section className="mb-[24px] rounded-[8px] bg-gray-50 p-[20px]">
              <Text className="m-0 text-[14px] leading-[20px] text-gray-600">
                If this was you, no further action is needed. If this was not you, change your password immediately and
                review your active sessions.
              </Text>
            </Section>

            <Section className="text-center">
              <Button
                href={notificationsUrl}
                className="box-border inline-block rounded-[8px] bg-blue-600 px-[32px] py-[14px] text-[16px] font-semibold text-white no-underline"
              >
                View notifications
              </Button>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default NewLoginAlertEmail;
