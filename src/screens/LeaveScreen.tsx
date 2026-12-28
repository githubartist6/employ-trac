
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  StatusBar,
  Image,
  RefreshControl,
} from "react-native";
import {
  ArrowLeft,
  Plus,
  Calendar,
  CheckCircle2,
  ClipboardList,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AddLeave from "../components/AddLeave";
// Note: You may need to update LeaveHistory to match this new styling
import LeaveHistory from "../components/LeaveHistory";
import LeaveBalance from "../components/LeaveBalance";

const LeaveScreen = () => {
  const navigation = useNavigation();
  const [showAddModal, setShowAddModal] = useState(false);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("Approved");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(false);
  const [leaveUsed, setLeaveUsed] = useState(0);
  const [totalLeave, setTotalLeave] = useState(0);
  const [availableLeave, setAvailableLeave] = useState(0);

  useEffect(() => {
    fetchEmployeeProfile();
  }, []);

  const fetchEmployeeProfile = async (isRefreshing = false) => {
    try {
      if (isRefreshing) {
        setRefreshing(true);
      }
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        (navigation as any).navigate("EmployeeLogin");
        return;
      }
      const response = await fetch(
        "https://employ-trac.onrender.com/employee/dashboard",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      const data = await response.json();
      if (data.success) {
        setEmployeeId(data.data.profile._id);
        const totalUsed =
          (data.data.profile.casualLeaveUsed || 0) +
          (data.data.profile.sickLeaveUsed || 0) +
          (data.data.profile.earnedLeaveUsed || 0);
        setLeaveUsed(totalUsed);
        const total =
          (data.data.profile.totalCasualLeave || 0) +
          (data.data.profile.totalSickLeave || 0) +
          (data.data.profile.totalEarnedLeave || 0);
        setTotalLeave(total);
        setAvailableLeave(total - totalUsed);
      }
    } catch (error) {
      console.error("Error fetching employee profile:", error);
    } finally {
      if (isRefreshing) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  const TabButton = ({ title }: { title: string }) => (
    <TouchableOpacity
      onPress={() => setActiveTab(title)}
      style={[styles.tabItem, activeTab === title && styles.activeTabItem]}
    >
      <Text
        style={[styles.tabText, activeTab === title && styles.activeTabText]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
  function onRefresh(): void {
    setRefreshTrigger(!refreshTrigger);
    fetchEmployeeProfile(true);
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header Section */}
      <View style={styles.purpleHeader}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity
              onPress={() => (navigation as any).navigate("Dashboard")}
            >
              <ArrowLeft size={24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowAddModal(true)}
              style={styles.submitBtn}
            >
              <Plus size={16} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.submitBtnText}>Submit Leave</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>Leave Summary</Text>
              <Text style={styles.headerSubtitle}>Manage your time off</Text>
            </View>
            {/* You can replace this with an actual image or illustration */}
            <View style={styles.illustrationPlaceholder}>
              <ClipboardList size={60} color="rgba(255,255,255,0.3)" />
            </View>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <LeaveBalance refresh={refreshTrigger} />
        {/* Custom Tabs */}
        <View style={styles.tabContainer}>
          <TabButton title="Review" />
          <TabButton title="Approved" />
          <TabButton title="Rejected" />
        </View>

        {/* History List Container */}
        <View style={styles.historySection}>
          <LeaveHistory employeeId={employeeId} activeTab={activeTab} refresh={refreshTrigger}/>
        </View>
      </ScrollView>

      <AddLeave
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        employeeId={employeeId}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FE",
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
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  submitBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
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
  content: {
    flex: 1,
    marginTop: -25, // Overlap effect
    paddingHorizontal: 20,
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
  },
  cardPeriod: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: "#F0F3FF",
    borderRadius: 15,
    padding: 15,
  },
  statLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    fontWeight: "500",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "800",
    color: "#333",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#E8EAF6",
    borderRadius: 25,
    padding: 5,
    marginTop: 8,
    marginBottom: 5,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 20,
  },
  activeTabItem: {
    backgroundColor: "#7B61FF",
  },
  tabText: {
    fontSize: 14,
    color: "#777",
    fontWeight: "600",
  },
  activeTabText: {
    color: "#fff",
  },
  historySection: {
    marginTop: 10,
  },
});

export default LeaveScreen;
