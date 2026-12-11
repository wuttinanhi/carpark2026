import { IUserFull } from "car-parking-reservation-library";
import React from "react";
import { View } from "react-native";
import { Button, Card, Text } from "react-native-paper";

export interface UserProfileDisplayProps {
  user: IUserFull;
  onEditPress: () => void;
}

export function UserProfileDisplay({
  user,
  onEditPress,
}: UserProfileDisplayProps) {
  return (
    <View>
      <Card>
        <Card.Content>
          <Text variant="titleLarge">User Profile</Text>

          <Text variant="bodyMedium">ID: #{user.id}</Text>
          <Text variant="bodyMedium">
            Name: {user.firstname} {user.lastname}
          </Text>
          <Text variant="bodyMedium">Email: {user.email}</Text>
          <Text variant="bodyMedium">Phone Number: {user.phone_number}</Text>
          <Text variant="bodyMedium">Citizen ID: {user.citizen_id}</Text>
        </Card.Content>

        <Card.Actions>
          <Button mode="contained" onPress={onEditPress}>
            Edit Profile
          </Button>
        </Card.Actions>
      </Card>
    </View>
  );
}
