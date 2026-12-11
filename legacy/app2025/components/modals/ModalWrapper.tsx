import * as React from "react";
import { Modal, Portal } from "react-native-paper";

type IModalWrapperProps = React.PropsWithChildren<{
  visible: boolean;
  onDissmiss?: () => void;
  // modalContent?: React.ReactNode;
  dismissable?: boolean;
}>;

export const ModalWrapper = ({
  visible: show,
  children,
  onDissmiss,
  dismissable,
}: IModalWrapperProps) => {
  const containerStyle = { backgroundColor: "white", padding: 20, margin: 20 };

  // return (
  //   <PaperProvider>
  //     <Portal>
  //       <Modal
  //         dismissable={dismissable}
  //         visible={visible}
  //         onDismiss={onDissmiss}
  //         contentContainerStyle={containerStyle}
  //       >
  //         {modalContent}
  //       </Modal>
  //     </Portal>

  //     {children}
  //   </PaperProvider>
  // );

  return (
    <>
      <Portal>
        <Modal
          dismissable={dismissable}
          visible={show}
          onDismiss={onDissmiss}
          contentContainerStyle={containerStyle}
        >
          {children}
        </Modal>
      </Portal>

      {/* <Button style={{ marginTop: 30 }} onPress={showModal}>
        Show
      </Button> */}
    </>
  );
};
