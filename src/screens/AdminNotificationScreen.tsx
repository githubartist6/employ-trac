import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Bell,
  Clock,
  ArrowLeft,
  ChevronRight,
  UserCheck,
  Calendar,
  DollarSign,
  FileText,
  IndianRupee,
} from "lucide-react-native";

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata?: any;
  userId?: {
    name: string;
    email: string;
  };
}

const timeAgo = (isoDate: string) => {
  const diff = Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
};

const AdminNotificationScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async (isRefreshing = false) => {
    try {
      if (isRefreshing) setRefreshing(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert("Error", "Authentication required. Please login again.");
        return;
      }
      const response = await fetch(
        `https://employ-trac.onrender.com/notifications/admin`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `HTTP ${response.status}: ${response.statusText}`
        );
      }
      const data = await response.json();
      setNotifications(data.notifications || []);
    } catch (error) {
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to load notifications"
      );
    } finally {
      if (isRefreshing) setRefreshing(false);
      else setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;
      await fetch(
        `https://employ-trac.onrender.com/notifications/${notificationId}/read`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      setNotifications((prev) =>
        prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
      );
    } catch (error) {}
  };

  const getNotificationColor = (type: string, metadata?: any) => {
    switch (type) {
      case "attendance":
        return "#16A34A"; // Green for attendance
      case "leave_approval":
        return "#F59E0B"; // Yellow for leave
      case "reimburse_approval":
        return "#3B82F6"; // Blue for reimbursement
      case "general":
        return "#8B5CF6"; // Purple for daily report
      default:
        return "#0EA5E9";
    }
  };

  const getNotificationIcon = (type: string, metadata?: any) => {
    const color = getNotificationColor(type, metadata);
    switch (type) {
      case "attendance":
        return <UserCheck size={20} color={color} />;
      case "leave_approval":
        return <Calendar size={20} color={color} />;
      case "reimburse_approval":
        return <IndianRupee size={20} color={color} />;
      case "general":
        return <FileText size={20} color={color} />;
      default:
        return <Bell size={20} color={color} />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const renderNotification = ({ item }: { item: Notification }) => {
    const borderColor = getNotificationColor(item.type, item.metadata);
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => {
          if (!item.isRead) {
            markAsRead(item._id);
          }
        }}
        style={[styles.card, !item.isRead && styles.unreadCard]}
      >
        <View style={[styles.leftBar, { backgroundColor: borderColor }]} />
        <View style={styles.cardContent}>
          <View style={styles.iconWrap}>
            {getNotificationIcon(item.type, item.metadata)}
          </View>
          <View style={styles.textWrap}>
            <Text
              style={[styles.title, !item.isRead && styles.titleUnread]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text style={styles.message} numberOfLines={2}>
              {item.message}
            </Text>
            {item.userId && item.userId.name && (
              <Text style={styles.employeeName}>
                Employee: {item.userId.name}
              </Text>
            )}
            <View style={styles.footerRow}>
              <View style={styles.timeRow}>
                <Clock size={14} color="#6B7280" />
                <Text style={styles.timeText}>{timeAgo(item.createdAt)}</Text>
              </View>
              {!item.isRead && <View style={styles.unreadDot} />}
            </View>
          </View>
          <ChevronRight size={20} color="#9CA3AF" />
        </View>
      </TouchableOpacity>
    );
  };

  const onRefresh = () => {
    fetchNotifications(true);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeCenter}>
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text style={styles.loadingText}>Loading notifications...</Text>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header Section */}
      <View style={styles.purpleHeader}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <ArrowLeft size={24} color="#fff" />
            </TouchableOpacity>
            {unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>

          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>Admin Notifications</Text>
              <Text style={styles.headerSubtitle}>
                Monitor employee activities and requests
              </Text>
            </View>
            <View style={styles.illustrationPlaceholder}>
              <Bell size={60} color="rgba(255,255,255,0.3)" />
            </View>
          </View>
        </SafeAreaView>
      </View>

      {notifications.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIconCircle}>
            <Bell size={64} color="#60A5FA" />
          </View>
          <Text style={styles.emptyTitle}>No notifications yet</Text>
          <Text style={styles.emptySubtitle}>
            Employee activities like check-ins, leave requests, and
            reimbursements will appear here.
          </Text>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={() => fetchNotifications(true)}
          >
            <Text style={styles.refreshButtonText}>Refresh</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          renderItem={renderNotification}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#0EA5E9"
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

export default AdminNotificationScreen;

const styles = StyleSheet.create({
  safeCenter: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    marginTop: 12,
    color: "#6B7280",
    fontSize: 14,
  },
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  purpleHeader: {
    backgroundColor: "#7B61FF",
    paddingHorizontal: 20,
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
  },
  illustrationPlaceholder: {
    marginBottom: -10,
  },
  unreadBadge: {
    backgroundColor: "#F97316",
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: "row",
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  unreadCard: {
    backgroundColor: "#EFF6FF",
  },
  leftBar: {
    width: 6,
  },
  cardContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  textWrap: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontSize: 15,
    color: "#0F172A",
    fontWeight: "600",
  },
  titleUnread: {
    color: "#042B4A",
  },
  message: {
    marginTop: 6,
    fontSize: 13,
    color: "#475569",
  },
  employeeName: {
    marginTop: 4,
    fontSize: 12,
    color: "#7C3AED",
    fontWeight: "500",
  },
  footerRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  timeText: {
    marginLeft: 6,
    color: "#6B7280",
    fontSize: 12,
  },
  unreadDot: {
    width: 8,
    height: 8,
    backgroundColor: "#0EA5E9",
    borderRadius: 99,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  emptyIconCircle: {
    backgroundColor: "#EFF6FF",
    width: 120,
    height: 120,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  emptySubtitle: {
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 18,
    paddingHorizontal: 18,
  },
  refreshButton: {
    backgroundColor: "#0EA5E9",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  refreshButtonText: {
    color: "#FFF",
    fontWeight: "700",
  },
});
