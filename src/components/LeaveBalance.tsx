import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Calendar, Heart, Briefcase } from "lucide-react-native";

const { width } = Dimensions.get("window");

const LeaveBalance = ({
  refresh,
  employeeId,
}: {
  refresh?: boolean;
  employeeId?: string;
}) => {
  const [loading, setLoading] = useState(true);
  const [leaveData, setLeaveData] = useState({
    totalCasualLeave: 0,
    casualLeaveUsed: 0,
    totalSickLeave: 0,
    sickLeaveUsed: 0,
    totalEarnedLeave: 0,
    earnedLeaveUsed: 0,
  });

  useEffect(() => {
  setLoading(true);
  fetchLeaveData();
}, [refresh, employeeId]);

  const fetchLeaveData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      let profileUrl = "https://employ-trac.onrender.com/employee/dashboard";
      let leavesUrl = "https://employ-trac.onrender.com/leave";

      if (employeeId) {
        profileUrl = `https://employ-trac.onrender.com/employee/${employeeId}`;
        leavesUrl = `https://employ-trac.onrender.com/leave/all/${employeeId}`;
      }

      // Fetch profile for total leaves
      const profileResponse = await fetch(profileUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const profileData = await profileResponse.json();
      if (!profileData.success) return;

      const profile = employeeId ? profileData.data : profileData.data.profile;

      // Fetch all leaves to calculate used leaves dynamically
      const leavesResponse = await fetch(leavesUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const leavesData = await leavesResponse.json();
      let casualUsed = 0;
      let sickUsed = 0;
      let earnedUsed = 0;

      if (leavesData.success) {
        const approvedLeaves = leavesData.data.filter(
  (leave: any) =>
    (leave.status || "").toLowerCase().trim() === "approved"
);
        const currentYear = new Date().getFullYear();
        const currentYearLeaves = approvedLeaves.filter(
          (leave: any) =>
            new Date(leave.startDate).getFullYear() === currentYear
        );
        currentYearLeaves.forEach((leave: any) => {
          const days =
            Math.ceil(
              (new Date(leave.endDate).getTime() -
                new Date(leave.startDate).getTime()) /
                (1000 * 60 * 60 * 24)
            ) + 1;
          if (leave.leaveType === "CL-CasualLeave") casualUsed += days;
          else if (leave.leaveType === "SL-SickLeave") sickUsed += days;
          else if (leave.leaveType === "EL-EarnedLeave") earnedUsed += days;
        });
      }

      setLeaveData({
        totalCasualLeave: profile.totalCasualLeave || 0,
        casualLeaveUsed: casualUsed,
        totalSickLeave: profile.totalSickLeave || 0,
        sickLeaveUsed: sickUsed,
        totalEarnedLeave: profile.totalEarnedLeave || 0,
        earnedLeaveUsed: earnedUsed,
      });
    } catch (error) {
      console.error("Error fetching leave data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }

  const totalUsed =
    leaveData.casualLeaveUsed +
    leaveData.sickLeaveUsed +
    leaveData.earnedLeaveUsed;

  const StatCard = ({ title, used, total, color, icon: Icon }: any) => (
    <View style={[styles.card, { borderLeftColor: color }]}>
      <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
        <Icon size={22} color={color} />
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSub}>
          <Text style={[styles.bold, { color }]}>{used}</Text> / {total} Days
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        <View style={styles.row}>
          <StatCard
            title="Casual Leave"
            used={leaveData.casualLeaveUsed}
            total={leaveData.totalCasualLeave}
            color="#4ECDC4"
            icon={Heart}
          />
          <StatCard
            title="Sick Leave"
            used={leaveData.sickLeaveUsed}
            total={leaveData.totalSickLeave}
            color="#FF6B6B"
            icon={Briefcase}
          />
        </View>
        <View style={styles.row}>
          <StatCard
            title="Earned Leave"
            used={leaveData.earnedLeaveUsed}
            total={leaveData.totalEarnedLeave}
            color="#FFD93D"
            icon={Calendar}
          />
          <View style={[styles.card, styles.totalCard]}>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>Total Leave Used</Text>
              <Text style={[styles.totalUsedText, { color: "#6C5CE7" }]}>
                {totalUsed} Days
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    padding: 10,
    backgroundColor: "#fff",
    borderRadius: 16,
    marginTop: 5,
  },
  header: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1A1A1A",
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  loadingContainer: {
    height: 150,
    justifyContent: "center",
    alignItems: "center",
  },
  grid: {
    flexDirection: "column",
  },
  row: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 14,
    width: "100%",
  },
  card: {
    width: (width - 65) / 2,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 8,
    marginHorizontal: 8,
    borderLeftWidth: 4,
    flexDirection: "row",
    alignItems: "center",
    // Shadow for iOS
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    // Elevation for Android
    elevation: 3,
    marginTop: 6,
  },
  totalCard: {
    borderLeftColor: "#6C5CE7",
    backgroundColor: "#F8F7FF",
  },
  iconContainer: {
    padding: 8,
    borderRadius: 12,
    marginRight: 10,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: "#666",
    textTransform: "uppercase",
  },
  cardSub: {
    fontSize: 14,
    color: "#333",
    marginTop: 2,
  },
  bold: {
    fontWeight: "800",
    fontSize: 16,
  },
  totalUsedText: {
    fontSize: 16,
    fontWeight: "800",
  },
});

export default LeaveBalance;
