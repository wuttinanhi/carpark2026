import {
  extractApiErrorMessage,
  SortDirection,
  type ChatHead,
} from "@carpark/shared";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, FAB, Text } from "react-native-paper";
import { ChatHeadCard } from "@/components/ChatHeadCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useServices } from "@/contexts/ServiceContext";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";

const PAGE_LIMIT = 15;

/**
 * Paginated chat inbox displaying recent driver and support conversations.
 */
export default function ChatListScreen() {
  const router = useRouter();
  const { services, showSnackbar } = useServices();

  const [chatHeads, setChatHeads] = useState<ChatHead[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const loadChatHeads = useCallback(
    async (targetPage: number, append: boolean) => {
      try {
        const result = await services.chat.listChatHeads({
          page: targetPage,
          limit: PAGE_LIMIT,
          order_by: "last_update_date",
          sort_by: SortDirection.DESC,
        });
        setPage(result.current_page);
        setTotalPages(Math.max(1, result.total_page));
        setChatHeads((prev) =>
          append ? [...prev, ...result.data] : result.data,
        );
      } catch (err) {
        showSnackbar(extractApiErrorMessage(err), SnackbarVariant.ERROR);
      }
    },
    [services, showSnackbar],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function initialFetch() {
        setLoading(true);
        await loadChatHeads(1, false);
        if (active) {
          setLoading(false);
        }
      }
      void initialFetch();
      return () => {
        active = false;
      };
    }, [loadChatHeads]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadChatHeads(1, false);
    setRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) {
      return;
    }
    setLoadingMore(true);
    await loadChatHeads(page + 1, true);
    setLoadingMore(false);
  };

  const handleOpenConversation = (targetUserId: number) => {
    router.push({
      pathname: "/chat/[userid]",
      params: { userid: String(targetUserId) },
    });
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Chat" />

      {loading && chatHeads.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <FlatList
          data={chatHeads}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
            />
          }
          renderItem={({ item }) => (
            <ChatHeadCard
              chatHead={item}
              onPress={handleOpenConversation}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text variant="titleMedium">No conversations yet</Text>
              <Text variant="bodyMedium" style={styles.emptySubtitle}>
                Look up a vehicle by license plate in the Cars tab to view its
                owner profile and start a chat.
              </Text>
              <Button
                mode="contained-tonal"
                icon="car-search"
                onPress={() => router.push("/(tabs)/cars")}
              >
                Find Driver by Plate
              </Button>
            </View>
          }
          ListFooterComponent={
            page < totalPages ? (
              <Button
                mode="outlined"
                onPress={() => void handleLoadMore()}
                loading={loadingMore}
                disabled={loadingMore}
                style={styles.loadMoreButton}
              >
                Load More
              </Button>
            ) : null
          }
        />
      )}

      <FAB
        icon="car-search"
        label="Find Driver"
        style={styles.fab}
        onPress={() => router.push("/(tabs)/cars")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    padding: 16,
    paddingBottom: 96,
    gap: 12,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
    paddingHorizontal: 16,
    gap: 12,
  },
  emptySubtitle: {
    opacity: 0.7,
    textAlign: "center",
  },
  loadMoreButton: {
    marginTop: 8,
  },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
  },
});
