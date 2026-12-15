import { Button, Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition, SectionMessage, Stack, Text } from '@forge/react';

interface Props {
  open: boolean;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: () => void;
}

// Deleting the draft can't be undone, and it is one click from the page's main buttons, so ask first.
export const DiscardModal = ({ open, busy, error, onClose, onConfirm }: Props) => (
  <ModalTransition>
    {open ? (
      <Modal onClose={onClose}>
        <ModalHeader>
          <ModalTitle>Delete your draft?</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Stack space="space.100">
            <Text>This deletes the mapped items and every answer you have written, in the app and in Rovo chat. Your answers will be lost.</Text>
            <Text>A handover page you already published stays in Confluence.</Text>
            {error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null}
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button appearance="subtle" onClick={onClose}>
            Cancel
          </Button>
          <Button appearance="danger" isDisabled={busy} onClick={onConfirm}>
            {busy ? 'Deleting' : 'Delete my draft'}
          </Button>
        </ModalFooter>
      </Modal>
    ) : null}
  </ModalTransition>
);
