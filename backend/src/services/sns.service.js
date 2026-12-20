import "dotenv/config";

import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const sns = new SNSClient({
  region: process.env.AWS_REGION || "us-east-1",
});

export const sendNotification = async (subject, message) => {
  const command = new PublishCommand({
    TopicArn: process.env.SNS_TOPIC_ARN,
    Subject: subject,
    Message: message,
  });

  const response = await sns.send(command);

  console.log("SNS notification sent:", response.MessageId);

  return response;
};

export const sendLeaveNotification = async ({
  employeeName,
  leaveType,
  startDate,
  endDate,
}) => {
  return sendNotification(
    "PeopleDesk - New Leave Request",
    `Employee: ${employeeName}
Leave Type: ${leaveType}
Start Date: ${startDate}
End Date: ${endDate}

Please log in to PeopleDesk to review this request.`,
  );
};
