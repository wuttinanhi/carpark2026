// /* eslint-disable react-native/no-inline-styles */

import { Card } from "react-bootstrap";

export interface IChatBubbleProps {
  left: boolean;
  text: string;
}

export function ChatBubble({ left, text }: IChatBubbleProps) {
  return (
    <div className={`w-50 mt-3 ${left ? "ms-1" : "ms-auto"}`}>
      <Card>
        <Card.Text className="p-2">{text}</Card.Text>
      </Card>
    </div>
  );
}
