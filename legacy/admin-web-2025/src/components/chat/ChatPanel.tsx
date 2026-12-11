import type { IChatHead } from "car-parking-reservation-library";
import { useCallback, useContext, useEffect, useState } from "react";
import { Card, Col, Row, Stack } from "react-bootstrap";
import { ServiceContext } from "../services/service.context";
import { ChatBox } from "./ChatBox";
import { ChatHead } from "./ChatHead";

export function ChatPanel() {
  const serviceContext = useContext(ServiceContext);

  // const [data, setData] = useState<any>();
  const [_error, setError] = useState<any>(null);

  const [loading, setLoading] = useState(true);

  const [chatHeadList, setChatHeadList] = useState<IChatHead[]>([]);
  const [selectedChatHead, setSelectedChatHead] = useState<IChatHead>();

  const loadData = useCallback(async () => {
    try {
      console.log("ChatPanel loadData");

      const result = await serviceContext.chatService.listChatHead({
        page: 1,
        limit: 100,
        order_by: "last_update_date",
        sort_by: "DESC",
      });

      console.log(result.data);
      console.log(result.data[0]);

      setChatHeadList(result.data);
      setSelectedChatHead(result.data[0]);

      setLoading(false);

      // console.log("ParkingLotDisplay->loadData", result);
    } catch (err) {
      console.error("Error loading data:", err);
      setError(err);
      setLoading(false);
    }
  }, [serviceContext]);

  useEffect(() => {
    // Only load data when we have an admin key
    // if (adminAuthContext.adminKey && adminAuthContext.adminKey !== "") {
    // }

    loadData();
  }, [loadData]);

  if (loading) return <p>Data Loading...</p>;

  // if (!data) return <p>No data available</p>;

  return (
    <Row>
      <Col xs={12} md={4}>
        <Stack gap={1}>
          <Card style={{ width: "100%", minHeight: "50vh" }}>
            {chatHeadList.map((chatHead) => (
              <div
                onClick={() => setSelectedChatHead(chatHead)}
                key={chatHead.id}
              >
                <ChatHead key={chatHead.id} chatHead={chatHead} />
              </div>
            ))}
          </Card>
        </Stack>
      </Col>

      <Col xs={12} md={8}>
        {selectedChatHead ? (
          <ChatBox chatHead={selectedChatHead} />
        ) : (
          <Card style={{ width: "100%", height: "50vh" }}>
            {/* <Card.Header>Chat</Card.Header> */}

            <Card.Body>
              <p>Please select a chat</p>
            </Card.Body>
          </Card>
        )}
      </Col>
    </Row>
  );
}
