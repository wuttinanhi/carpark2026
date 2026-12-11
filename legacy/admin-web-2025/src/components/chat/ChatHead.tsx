import type { IChatHead } from "car-parking-reservation-library";
import Card from "react-bootstrap/Card";
import { timeAgo } from "../../utils/time";

export interface ChatHeadProps {
  chatHead: IChatHead;
}

export function ChatHead({ chatHead }: ChatHeadProps) {
  return (
    <Card
      className="card rounded-0"
      // style={{ width: "20rem" }}
    >
      {/* <Card.Img variant="top" src="holder.js/100px180" /> */}

      <Card.Body>
        <Card.Title>
          {chatHead.target_user?.firstname} {chatHead.target_user?.lastname} #
          {chatHead.target_user?.id}
        </Card.Title>
        <Card.Text>
          {chatHead.last_chat?.message}

          <br />

          {chatHead.last_update_date && (
            <small className="text-muted">
              {timeAgo(new Date(chatHead.last_update_date))}
            </small>
          )}
        </Card.Text>

        {/* <Button variant="primary">Go somewhere</Button> */}
      </Card.Body>
    </Card>
  );
}
