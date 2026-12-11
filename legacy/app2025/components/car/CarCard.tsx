import { ServiceContext } from "@/contexts/service.context";
import { ICar } from "car-parking-reservation-library";
import React, { useContext } from "react";
import { Avatar, Button, Card } from "react-native-paper";
import { defaultStyles } from "../../styles/default.style";

export interface ICarCardProps {
  car: ICar;
  onEditPress?: (data: ICar) => void;
  reloadHandler?: () => void;
}

export const CarCard = ({ car, onEditPress, reloadHandler }: ICarCardProps) => {
  const serviceContext = useContext(ServiceContext);

  async function onCarDeletePress() {
    await serviceContext.carService.removeCar(car.id);
    if (reloadHandler) {
      reloadHandler();
    }
  }

  return (
    <Card style={defaultStyles.mt05}>
      <Card.Title
        title={`     ${car.type}`}
        subtitle={`     ${car.license_plate}`}
        left={() => <Avatar.Icon icon="car" />}
      />
      <Card>
        <Card.Actions>
          <Button mode="outlined" onPress={onCarDeletePress}>
            Delete
          </Button>
          <Button
            mode="contained"
            onPress={() => {
              if (onEditPress) {
                onEditPress(car);
              }
            }}
          >
            Edit Car Info
          </Button>
        </Card.Actions>
      </Card>
    </Card>
  );
};
