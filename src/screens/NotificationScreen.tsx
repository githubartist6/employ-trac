import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StatusBar,
  Modal,
  ScrollView,
  useWindowDimensions,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  Bell,
  CheckCircle,
  XCircle,
  Clock,
  ArrowLeft,
  Trash2,
  X,
  CalendarDays,
  CheckCircle2,
  Circle,
  Eye,
  Info,
} from "lucide-react-native";

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata?: any;
}

const HIDDEN_NOTIFICATIONS_KEY = "user_hidden_notifications";

const isAttendanceNotification = (item: Notification): boolean => {
  const type = (item.type || "").toLowerCase();
  const title = (item.title || "").toLowerCase();
  const message = (item.message || "").toLowerCase();

  return (
    type.includes("attendance") ||
    title.includes("check-in") ||
    title.includes("check in") ||
    title.includes("check-out") ||
    title.includes("check out") ||
    title.includes("attendance") ||
    message.includes("checked in") ||
    message.includes("checked out")
  );
};

const getHiddenKey = async () => {
  const userId = await AsyncStorage.getItem("userId");
  return userId
    ? `${HIDDEN_NOTIFICATIONS_KEY}_${userId}`
    : HIDDEN_NOTIFICATIONS_KEY;
};

const timeAgo = (isoDate: string) => {
  const date = new Date(isoDate);

  if (isNaN(date.getTime())) return "Recently";

  const diff = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;

  return `${Math.floor(diff / 86400)}d ago`;
};

const formatDate = (isoDate: string) => {
  const date = new Date(isoDate);

  if (isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatLabel = (value: string) => {
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/\b\w/g, char => char.toUpperCase());
};

const formatMetadataValue = (value: any): string => {
  if (value === null || value === undefined) return "N/A";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);

  return String(value);
};

const NotificationScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { height, width } = useWindowDimensions();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hiddenNotifications, setHiddenNotifications] = useState<string[]>([]);
  const [selectedNotification, setSelectedNotification] =
    useState<Notification | null>(null);

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Load user-specific hidden notification IDs
  const loadHiddenNotifications = async (): Promise<string[]> => {
    try {
      const key = await getHiddenKey();
      const saved = await AsyncStorage.getItem(key);

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setHiddenNotifications(parsed);
          return parsed;
        }
      }

      setHiddenNotifications([]);
      return [];
    } catch {
      return [];
    }
  };

  // Fetch notifications (excluding attendance)
  const fetchNotifications = async (isRefreshing = false) => {
    try {
      if (isRefreshing) setRefreshing(true);

      const token = await AsyncStorage.getItem("token");
      const userId = await AsyncStorage.getItem("userId");

      if (!token || !userId) {
        Alert.alert(
          "Error",
          "Authentication required. Please login again."
        );
        return;
      }

      const response = await fetch(
        `https://employ-trac.onrender.com/notifications/user/${userId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch notifications");
      }

      const data = await response.json();
      const hiddenIds = await loadHiddenNotifications();

      const allNotifications: Notification[] =
        data.notifications || data.data || (Array.isArray(data) ? data : []);

      setNotifications(
        allNotifications.filter(
          item =>
            !hiddenIds.includes(item._id) &&
            !isAttendanceNotification(item)
        )
      );
    } catch {
      Alert.alert("Error", "Failed to load notifications");
    } finally {
      if (isRefreshing) setRefreshing(false);
      else setLoading(false);
    }
  };

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
  try {
    const id = String(notificationId);
    const token = await AsyncStorage.getItem("token");
    if (!token) return;

    const response = await fetch(
      `https://employ-trac.onrender.com/notifications/${id}/read`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Status ${response.status}`);
    }

    setNotifications((prev) =>
      prev.map((n) => (String(n._id) === id ? { ...n, isRead: true } : n))
    );

    setSelectedNotification((prev) =>
      prev && String(prev._id) === id ? { ...prev, isRead: true } : prev
    );
  } catch (error) {
    console.log("Mark as read failed:", error);
  }
};

  // Open notification details
  const openNotification = (item: Notification) => {
    setSelectedNotification({
      ...item,
      isRead: true,
    });

    if (!item.isRead) {
      setNotifications(prev =>
        prev.map(n =>
          n._id === item._id ? { ...n, isRead: true } : n
        )
      );

      markAsRead(item._id);
    }
  };

  // Hide notification for current user only
  const hideNotification = (notificationId: string) => {
    Alert.alert(
      "Delete Notification",
      "This notification will be hidden from your app.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const key = await getHiddenKey();
              const updatedHiddenIds = [
                ...new Set([...hiddenNotifications, notificationId]),
              ];

              await AsyncStorage.setItem(
                key,
                JSON.stringify(updatedHiddenIds)
              );

              setHiddenNotifications(updatedHiddenIds);

              setNotifications(prev =>
                prev.filter(item => item._id !== notificationId)
              );

              setSelectedNotification(null);
            } catch {
              Alert.alert(
                "Error",
                "Unable to hide notification. Please try again."
              );
            }
          },
        },
      ]
    );
  };

  // Notification colors
  const getNotificationColor = (type: string, metadata?: any) => {
    if (metadata?.status === "approved") return "#16A34A";
    if (metadata?.status === "rejected") return "#DC2626";

    return "#7B61FF";
  };

  // Notification icons
  const getNotificationIcon = (
    type: string,
    metadata?: any,
    size = 20
  ) => {
    const color = getNotificationColor(type, metadata);

    if (metadata?.status === "approved") {
      return <CheckCircle size={size} color={color} />;
    }

    if (metadata?.status === "rejected") {
      return <XCircle size={size} color={color} />;
    }

    return <Bell size={size} color={color} />;
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const metadataEntries = selectedNotification?.metadata
    ? Object.entries(selectedNotification.metadata).filter(
        ([, value]) =>
          value !== null &&
          value !== undefined &&
          typeof value !== "function"
      )
    : [];

  // Notification card
  const renderNotification = ({ item }: { item: Notification }) => {
    const borderColor = getNotificationColor(item.type, item.metadata);

    return (
      <View
        className={`mb-3 flex-row overflow-hidden rounded-2xl border border-slate-100 ${
          item.isRead ? "bg-white" : "bg-[#EEF0FF]"
        }`}
        style={{
          elevation: 2,
          shadowColor: "#000",
          shadowOpacity: 0.05,
          shadowRadius: 7,
          shadowOffset: { width: 0, height: 3 },
        }}
      >
        <View
          style={{
            width: 5,
            backgroundColor: borderColor,
          }}
        />

        <Pressable
          className="flex-1 flex-row items-center p-3"
          onPress={() => openNotification(item)}
        >
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-slate-100">
            {getNotificationIcon(item.type, item.metadata, 22)}
          </View>

          <View className="flex-1">
            <View className="flex-row items-center">
              <Text
                className={`flex-1 text-sm ${
                  item.isRead
                    ? "font-semibold text-slate-800"
                    : "font-extrabold text-[#263B80]"
                }`}
                numberOfLines={1}
              >
                {item.title}
              </Text>

              {!item.isRead && (
                <View className="ml-2 h-2 w-2 rounded-full bg-[#4F6BED]" />
              )}
            </View>

            <Text
              className="mt-1 text-xs leading-5 text-slate-500"
              numberOfLines={2}
            >
              {item.message}
            </Text>

            <View className="mt-2 flex-row items-center">
              <Clock size={13} color="#94A3B8" />

              <Text className="ml-1.5 text-[11px] text-slate-400">
                {timeAgo(item.createdAt)}
              </Text>

              <View
                className={`ml-3 rounded-full px-2 py-1 ${
                  item.isRead ? "bg-green-100" : "bg-orange-50"
                }`}
              >
                <Text
                  className={`text-[10px] font-bold ${
                    item.isRead ? "text-green-700" : "text-orange-700"
                  }`}
                >
                  {item.isRead ? "Read" : "Unread"}
                </Text>
              </View>
            </View>
          </View>

          <View className="ml-2">
            <Eye size={17} color="#94A3B8" />
          </View>
        </Pressable>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => hideNotification(item._id)}
          className="mr-2 h-10 w-10 self-center items-center justify-center rounded-xl bg-red-50"
          hitSlop={{
            top: 8,
            bottom: 8,
            left: 8,
            right: 8,
          }}
        >
          <Trash2 size={18} color="#DC2626" />
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#7B61FF" />

        <Text className="mt-3 text-sm text-slate-500">
          Loading notifications...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <StatusBar barStyle="light-content" backgroundColor="#7B61FF" />

      {/* Header */}
      <View className="rounded-b-[30px] bg-[#7B61FF] px-5 pb-9">
        <SafeAreaView edges={["top"]}>
          <View className="mt-2 flex-row items-center justify-between">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="h-10 w-10 items-center justify-center rounded-xl bg-white/15"
            >
              <ArrowLeft size={23} color="#FFFFFF" />
            </TouchableOpacity>

            {unreadCount > 0 && (
              <View className="min-w-8 items-center justify-center rounded-full bg-orange-500 px-3 py-1.5">
                <Text className="text-xs font-bold text-white">
                  {unreadCount}
                </Text>
              </View>
            )}
          </View>

          <View className="mt-6 flex-row items-end justify-between">
            <View className="flex-1">
              <Text className="text-3xl font-extrabold text-white">
                Notifications
              </Text>

              <Text className="mt-1 text-sm text-white/80">
                Stay updated — all your alerts in one place
              </Text>

              <View className="mt-4 flex-row items-center">
                <View className="mr-2 rounded-full bg-white/20 px-3 py-1.5">
                  <Text className="text-xs font-semibold text-white">
                    {notifications.length} Total
                  </Text>
                </View>

                <View className="rounded-full bg-white/20 px-3 py-1.5">
                  <Text className="text-xs font-semibold text-white">
                    {unreadCount} Unread
                  </Text>
                </View>
              </View>
            </View>

            <View className="mb-1 ml-3 h-20 w-20 items-center justify-center rounded-3xl bg-white/15">
              <Bell size={42} color="#FFFFFF" />
            </View>
          </View>
        </SafeAreaView>
      </View>

      {/* Notification List */}
      {notifications.length === 0 ? (
        <View className="flex-1 items-center justify-center px-7">
          <View className="mb-5 h-28 w-28 items-center justify-center rounded-3xl bg-violet-100">
            <Bell size={52} color="#7B61FF" />
          </View>

          <Text className="text-xl font-bold text-slate-800">
            You're all caught up
          </Text>

          <Text className="mt-2 text-center text-sm leading-6 text-slate-500">
            No notifications yet. When something important happens,
            you'll see it here.
          </Text>

          <TouchableOpacity
            className="mt-6 rounded-xl bg-[#7B61FF] px-6 py-3"
            onPress={() => fetchNotifications(true)}
          >
            <Text className="font-semibold text-white">
              Refresh
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => item._id}
          renderItem={renderNotification}
          contentContainerStyle={{
            paddingHorizontal: width < 360 ? 12 : 16,
            paddingTop: 20,
            paddingBottom: 35,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchNotifications(true)}
              tintColor="#7B61FF"
              colors={["#7B61FF"]}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Notification Details Bottom Sheet */}
      <Modal
        visible={!!selectedNotification}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setSelectedNotification(null)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            className="absolute inset-0 bg-black/50"
            onPress={() => setSelectedNotification(null)}
          />

          {selectedNotification && (
            <View
              className="w-full overflow-hidden rounded-t-[30px] bg-white"
              style={{ maxHeight: height * 0.84 }}
            >
              <View className="border-b border-slate-100 px-5 pb-4 pt-3">
                <View className="mb-4 items-center">
                  <View className="h-1.5 w-12 rounded-full bg-slate-200" />
                </View>

                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text className="text-xl font-bold text-slate-900">
                      Notification Details
                    </Text>

                    <Text className="mt-1 text-xs text-slate-400">
                      Complete notification information
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => setSelectedNotification(null)}
                    className="ml-3 h-10 w-10 items-center justify-center rounded-full bg-slate-100"
                  >
                    <X size={20} color="#475569" />
                  </TouchableOpacity>
                </View>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 20,
                  paddingTop: 20,
                  paddingBottom: 20,
                }}
              >
                <View className="mb-5 flex-row items-center justify-between">
                  <View
                    className="flex-row items-center rounded-full px-3 py-2"
                    style={{
                      backgroundColor:
                        `${getNotificationColor(
                          selectedNotification.type,
                          selectedNotification.metadata
                        )}15`,
                    }}
                  >
                    {getNotificationIcon(
                      selectedNotification.type,
                      selectedNotification.metadata,
                      16
                    )}

                    <Text
                      className="ml-2 text-xs font-bold"
                      style={{
                        color: getNotificationColor(
                          selectedNotification.type,
                          selectedNotification.metadata
                        ),
                      }}
                    >
                      {formatLabel(selectedNotification.type || "general")}
                    </Text>
                  </View>

                  <View
                    className={`flex-row items-center rounded-full px-3 py-2 ${
                      selectedNotification.isRead
                        ? "bg-green-50"
                        : "bg-orange-50"
                    }`}
                  >
                    {selectedNotification.isRead ? (
                      <CheckCircle2 size={14} color="#16A34A" />
                    ) : (
                      <Circle size={14} color="#F59E0B" />
                    )}

                    <Text
                      className={`ml-1.5 text-xs font-semibold ${
                        selectedNotification.isRead
                          ? "text-green-700"
                          : "text-orange-700"
                      }`}
                    >
                      {selectedNotification.isRead ? "Read" : "Unread"}
                    </Text>
                  </View>
                </View>

                <View className="mb-5 rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
                  <View className="mb-3 h-12 w-12 items-center justify-center rounded-xl bg-white">
                    {getNotificationIcon(
                      selectedNotification.type,
                      selectedNotification.metadata,
                      25
                    )}
                  </View>

                  <Text className="text-lg font-bold leading-7 text-slate-900">
                    {selectedNotification.title || "Notification"}
                  </Text>

                  <Text className="mt-3 text-sm leading-6 text-slate-600">
                    {selectedNotification.message || "No message available."}
                  </Text>
                </View>

                <View className="mb-5">
                  <Text className="mb-3 text-base font-bold text-slate-900">
                    Date & Time
                  </Text>

                  <View className="rounded-2xl border border-slate-100 bg-white p-4">
                    <View className="flex-row items-center">
                      <View className="h-10 w-10 items-center justify-center rounded-xl bg-violet-50">
                        <CalendarDays size={19} color="#7B61FF" />
                      </View>

                      <View className="ml-3 flex-1">
                        <Text className="text-xs text-slate-400">
                          Created At
                        </Text>

                        <Text className="mt-1 text-sm font-semibold text-slate-800">
                          {formatDate(selectedNotification.createdAt)}
                        </Text>
                      </View>
                    </View>

                    <View className="mt-4 flex-row items-center border-t border-slate-100 pt-3">
                      <Clock size={17} color="#64748B" />

                      <Text className="ml-2 text-sm text-slate-600">
                        {timeAgo(selectedNotification.createdAt)}
                      </Text>
                    </View>
                  </View>
                </View>

                {metadataEntries.length > 0 && (
                  <View className="mb-5">
                    <View className="mb-3 flex-row items-center">
                      <Info size={17} color="#7B61FF" />

                      <Text className="ml-2 text-base font-bold text-slate-900">
                        Additional Information
                      </Text>
                    </View>

                    <View className="rounded-2xl border border-slate-100 bg-white p-4">
                      {metadataEntries.map(([key, value], index) => (
                        <View
                          key={key}
                          className={`py-3 ${
                            index !== metadataEntries.length - 1
                              ? "border-b border-slate-100"
                              : ""
                          }`}
                        >
                          <Text className="text-xs text-slate-400">
                            {formatLabel(key)}
                          </Text>

                          <Text className="mt-1 text-sm font-medium text-slate-700">
                            {formatMetadataValue(value)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                <View className="mb-4 rounded-xl bg-slate-50 p-3">
                  <Text className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Notification ID
                  </Text>

                  <Text className="mt-1 text-xs text-slate-500">
                    {selectedNotification._id}
                  </Text>
                </View>
              </ScrollView>

              <View className="flex-row border-t border-slate-100 bg-white px-5 pb-6 pt-4">
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    hideNotification(selectedNotification._id)
                  }
                  className="mr-3 h-12 flex-1 flex-row items-center justify-center rounded-xl border border-red-100 bg-red-50"
                >
                  <Trash2 size={18} color="#DC2626" />

                  <Text className="ml-2 text-sm font-bold text-red-600">
                    Delete
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setSelectedNotification(null)}
                  className="h-12 flex-1 flex-row items-center justify-center rounded-xl bg-[#7B61FF]"
                >
                  <CheckCircle2 size={18} color="#FFFFFF" />

                  <Text className="ml-2 text-sm font-bold text-white">
                    Close
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

export default NotificationScreen;