import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import { ArrowLeft, Calendar, FileText, User } from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface LeaveDetail {
  _id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  employee: {
    _id: string;
    name: string;
    email: string;
  };
}

const LeaveDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { leaveId } = route.params as { leaveId: string };
  const [leave, setLeave] = useState<LeaveDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchLeaveDetail();
  }, []);

  const fetchLeaveDetail = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        (navigation as any).navigate("EmployeeLogin");
        return;
      }

      const response = await fetch(
        `https://employ-trac.onrender.com/leave/${leaveId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch leave details");
      }

      const data = await response.json();
      if (data.success) {
        setLeave(data.data);
      } else {
        throw new Error(data.message || "Failed to load leave details");
      }
    } catch (error) {
      console.error("Error fetching leave details:", error);
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to load leave details"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchLeaveDetail();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return "✔️";
      case "pending":
        return "⌛";
      case "rejected":
        return "❌";
      default:
        return "❓";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "#2E7D32"; // dark green
      case "pending":
        return "#F9A825"; // amber/dark yellow
      case "rejected":
        return "#C62828"; // dark red
      default:
        return "#616161"; // grey
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const calculateLeaveDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#1976D2" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Leave Details</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1976D2" />
          <Text style={styles.loadingText}>Loading details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!leave) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#1976D2" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Leave Details</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Leave not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color="#1976D2" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Leave Details</Text>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Calendar size={40} color="#fff" />
          </View>
          <Text style={styles.title}>
            {leave.leaveType.replace(/([A-Z])/g, " $1").trim()}
          </Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(leave.status) + "33" },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(leave.status) },
              ]}
            >
              {getStatusIcon(leave.status)}{" "}
              {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
            </Text>
          </View>
        </View>

        <View style={styles.detailsContainer}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Leave Information</Text>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Leave Type</Text>
              <Text style={styles.value}>
                {leave.leaveType.replace(/([A-Z])/g, " $1").trim()}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Start Date</Text>
              <Text style={styles.value}>{formatDate(leave.startDate)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>End Date</Text>
              <Text style={styles.value}>{formatDate(leave.endDate)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Duration</Text>
              <Text style={styles.value}>
                {calculateLeaveDays(leave.startDate, leave.endDate)} day(s)
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Status</Text>
              <Text
                style={[
                  styles.value,
                  { color: getStatusColor(leave.status), fontWeight: "700" },
                ]}
              >
                {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reason</Text>
            <View style={styles.reasonBox}>
              <FileText size={20} color="#1976D2" />
              <Text style={styles.reasonText}>{leave.reason}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Employee Information</Text>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Name</Text>
              <View style={styles.employeeInfo}>
                <Text style={[styles.value, { marginLeft: 6 }]}>
                  {leave.employee.name}
                </Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.value}>{leave.employee.email}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Submission Details</Text>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Applied On</Text>
              <Text style={styles.value}>{formatDate(leave.createdAt)}</Text>
            </View>
            {leave.updatedAt !== leave.createdAt && (
              <View style={styles.detailRow}>
                <Text style={styles.label}>Last Updated</Text>
                <Text style={styles.value}>{formatDate(leave.updatedAt)}</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#E3F2FD",
  },
  headerBar: {
    backgroundColor: "#fff",
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  backButton: {
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1976D2",
  },
  scrollContainer: {
    flex: 1,
  },
  header: {
    backgroundColor: "#1976D2",
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    alignItems: "center",
  },
  iconCircle: {
    backgroundColor: "#1565C0",
    padding: 20,
    borderRadius: 50,
    marginBottom: 16,
    shadowColor: "#0D47A1",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 12,
    textAlign: "center",
    letterSpacing: 1,
  },
  statusBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 18,
    fontWeight: "600",
  },
  detailsContainer: {
    padding: 20,
  },
  section: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 18,
    marginBottom: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 6,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1565C0",
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomColor: "#E3F2FD",
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 16,
    color: "#546E7A",
    flex: 1,
    fontWeight: "600",
  },
  value: {
    fontSize: 16,
    color: "#212121",
    fontWeight: "500",
    flex: 2,
    textAlign: "right",
  },
  reasonBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#E3F2FD",
    padding: 12,
    borderRadius: 12,
  },
  reasonText: {
    fontSize: 16,
    color: "#37474F",
    marginLeft: 12,
    lineHeight: 22,
    flex: 1,
  },
  employeeInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    flex: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#90A4AE",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 18,
    color: "#D32F2F",
  },
});

export default LeaveDetailScreen;
