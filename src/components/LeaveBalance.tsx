import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Calendar,
  Heart,
  Briefcase,
  CheckCircle2,
} from "lucide-react-native";

const { width } = Dimensions.get("window");

const API_URL = "https://employ-trac.onrender.com";

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  lavender: "#EEF0FF",
  text: "#263247",
  muted: "#8791A5",
  border: "#E8ECF4",
  green: "#15803D",
  orange: "#EA8A25",
  red: "#DC5454",
};

interface LeaveData {
  totalCasualLeave: number;
  casualLeaveUsed: number;
  totalSickLeave: number;
  sickLeaveUsed: number;
  totalEarnedLeave: number;
  earnedLeaveUsed: number;
}

interface LeaveRecord {
  _id?: string;
  leaveType?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  days?: number;
  totalDays?: number;
  halfDay?: boolean;
  isHalfDay?: boolean;
}

const initialLeaveData: LeaveData = {
  totalCasualLeave: 0,
  casualLeaveUsed: 0,
  totalSickLeave: 0,
  sickLeaveUsed: 0,
  totalEarnedLeave: 0,
  earnedLeaveUsed: 0,
};

// Parse API response safely
const parseResponse = async (response: Response) => {
  const text = await response.text();

  let data: any;

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error("Invalid response received from server.");
  }

  if (!response.ok) {
    const err: any = new Error(
      data?.message || `Server error (${response.status})`
    );
    err.status = response.status;
    throw err;
  }

  return data;
};

// Calculate inclusive calendar days
const getLeaveDays = (leave: LeaveRecord): number => {
  if (leave.halfDay || leave.isHalfDay) {
    return 0.5;
  }

  const apiDays = Number(leave.days ?? leave.totalDays);

  if (Number.isFinite(apiDays) && apiDays > 0) {
    return apiDays;
  }

  if (!leave.startDate || !leave.endDate) {
    return 0;
  }

  const start = new Date(leave.startDate);
  const end = new Date(leave.endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }

  const startUTC = Date.UTC(
    start.getUTCFullYear(),
    start.getUTCMonth(),
    start.getUTCDate()
  );

  const endUTC = Date.UTC(
    end.getUTCFullYear(),
    end.getUTCMonth(),
    end.getUTCDate()
  );

  return Math.max(
    0,
    Math.round((endUTC - startUTC) / 86400000) + 1
  );
};

// Identify leave category
const getLeaveCategory = (leaveType: string) => {
  const type = String(leaveType || "").toLowerCase();

  if (type.includes("casual") || type.startsWith("cl")) {
    return "casual";
  }

  if (type.includes("sick") || type.startsWith("sl")) {
    return "sick";
  }

  if (type.includes("earned") || type.startsWith("el")) {
    return "earned";
  }

  return null;
};

const LeaveBalance = ({
  refresh,
  employeeId,
}: {
  refresh?: boolean;
  employeeId?: string;
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [leaveData, setLeaveData] =
    useState<LeaveData>(initialLeaveData);

  const fetchLeaveData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Login token not found. Please login again.");
      }

      const storedRole = String(
        (await AsyncStorage.getItem("role")) || ""
      )
        .toLowerCase()
        .replace(/[\s_-]/g, "");

      const isAdmin =
        storedRole === "admin" || storedRole === "superadmin";

      const useEmployeeRoute = Boolean(employeeId && isAdmin);

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
      };

      const fetchPair = async (asAdminTarget: boolean) => {
        const profileUrl =
          asAdminTarget && employeeId
            ? `${API_URL}/employee/${employeeId}`
            : `${API_URL}/employee/dashboard`;

        const leavesUrl =
          asAdminTarget && employeeId
            ? `${API_URL}/leave/all/${employeeId}`
            : `${API_URL}/leave`;

        const [profileResponse, leavesResponse] = await Promise.all([
          fetch(profileUrl, { method: "GET", headers, cache: "no-store" }),
          fetch(leavesUrl, { method: "GET", headers, cache: "no-store" }),
        ]);

        const [profileResult, leavesResult] = await Promise.all([
          parseResponse(profileResponse),
          parseResponse(leavesResponse),
        ]);

        return { profileResult, leavesResult, asAdminTarget };
      };

      let result;
      try {
        result = await fetchPair(useEmployeeRoute);
      } catch (err: any) {
        // If a non-admin caller ever hits admin-only employee routes, fall back to self endpoints
        if (useEmployeeRoute && (err?.status === 403 || err?.status === 401)) {
          result = await fetchPair(false);
        } else {
          throw err;
        }
      }

      const { profileResult, leavesResult, asAdminTarget } = result;

      if (!profileResult?.success) {
        throw new Error(
          profileResult?.message || "Unable to fetch employee profile."
        );
      }

      const profile = asAdminTarget
        ? profileResult.data
        : profileResult.data?.profile || profileResult.data;

      if (!profile) {
        throw new Error("Employee profile not found.");
      }

      if (!leavesResult?.success || !Array.isArray(leavesResult.data)) {
        throw new Error(
          leavesResult?.message || "Unable to fetch leave records."
        );
      }

      const leaves: LeaveRecord[] = leavesResult.data;

      let casualUsed = 0;
      let sickUsed = 0;
      let earnedUsed = 0;

      const currentYear = new Date().getFullYear();

      leaves.forEach((leave) => {
        const status = String(leave.status || "")
          .toLowerCase()
          .trim();

        // Only approved leaves are deducted
        if (status !== "approved") return;

        if (!leave.startDate) return;

        const start = new Date(leave.startDate);

        if (Number.isNaN(start.getTime())) return;

        // Count approved leaves starting in current year
        if (start.getFullYear() !== currentYear) return;

        const days = getLeaveDays(leave);

        if (days <= 0) return;

        const category = getLeaveCategory(leave.leaveType || "");

        if (category === "casual") {
          casualUsed += days;
        } else if (category === "sick") {
          sickUsed += days;
        } else if (category === "earned") {
          earnedUsed += days;
        }
      });

      setLeaveData({
        totalCasualLeave: Number(profile.totalCasualLeave || 0),
        casualLeaveUsed: casualUsed,

        totalSickLeave: Number(profile.totalSickLeave || 0),
        sickLeaveUsed: sickUsed,

        totalEarnedLeave: Number(profile.totalEarnedLeave || 0),
        earnedLeaveUsed: earnedUsed,
      });
    } catch (err: any) {
      console.error("Leave balance error:", err);
      setError(err.message || "Unable to load leave balance.");
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    fetchLeaveData();
  }, [fetchLeaveData, refresh]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.purple} />
        <Text style={styles.loadingText}>Updating leave balance...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Unable to load leave balance</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const totalUsed =
    leaveData.casualLeaveUsed +
    leaveData.sickLeaveUsed +
    leaveData.earnedLeaveUsed;

  const totalQuota =
    leaveData.totalCasualLeave +
    leaveData.totalSickLeave +
    leaveData.totalEarnedLeave;

  const totalLeft = Math.max(0, totalQuota - totalUsed);

  const StatCard = ({
    title,
    used,
    total,
    color,
    bg,
    icon: Icon,
  }: {
    title: string;
    used: number;
    total: number;
    color: string;
    bg: string;
    icon: any;
  }) => {
    const left = Math.max(0, total - used);

    const percentage =
      total > 0
        ? Math.min(100, (used / total) * 100)
        : 0;

    return (
      <View style={[styles.card, { borderTopColor: color }]}>
        <View style={styles.cardTop}>
          <View style={[styles.iconContainer, { backgroundColor: bg }]}>
            <Icon size={18} color={color} />
          </View>

          <View style={[styles.pill, { backgroundColor: bg }]}>
            <Text style={[styles.pillText, { color }]}>
              {left} Left
            </Text>
          </View>
        </View>

        <Text style={styles.cardTitle} numberOfLines={1}>
          {title}
        </Text>

        <View style={styles.detailsRow}>
          <View>
            <Text style={styles.detailLabel}>Used</Text>
            <Text style={[styles.usedValue, { color }]}>
              {used} days
            </Text>
          </View>

          <View style={styles.rightDetail}>
            <Text style={styles.detailLabel}>Available</Text>
            <Text style={styles.availableValue}>
              {left} days
            </Text>
          </View>
        </View>

        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${percentage}%`,
                backgroundColor: color,
              },
            ]}
          />
        </View>

        <Text style={styles.totalHint}>
          {used} used out of {total} days
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.sectionTitle}>Leave Balance</Text>
          <Text style={styles.headerHint}>
            Your approved leave summary
          </Text>
        </View>

        <View style={styles.totalPill}>
          <Text style={styles.totalPillText}>
            {totalLeft} Days Left
          </Text>
        </View>
      </View>

      {/* LEAVE CARDS */}
      <View style={styles.grid}>
        <View style={styles.row}>
          <StatCard
            title="Casual Leave"
            used={leaveData.casualLeaveUsed}
            total={leaveData.totalCasualLeave}
            color={COLORS.purple}
            bg={COLORS.lavender}
            icon={Heart}
          />

          <StatCard
            title="Sick Leave"
            used={leaveData.sickLeaveUsed}
            total={leaveData.totalSickLeave}
            color={COLORS.orange}
            bg="#FFF7EC"
            icon={Briefcase}
          />
        </View>

        <View style={styles.row}>
          <StatCard
            title="Earned Leave"
            used={leaveData.earnedLeaveUsed}
            total={leaveData.totalEarnedLeave}
            color={COLORS.green}
            bg="#ECFDF3"
            icon={Calendar}
          />

          {/* TOTAL SUMMARY */}
          <View style={[styles.card, styles.totalCard]}>
            <View style={styles.cardTop}>
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: COLORS.lavender },
                ]}
              >
                <CheckCircle2 size={18} color={COLORS.navy} />
              </View>

              <View style={styles.navyBadge}>
                <Text style={styles.navyBadgeText}>
                  {totalLeft} Left
                </Text>
              </View>
            </View>

            <Text style={styles.cardTitle}>Total Summary</Text>

            <Text style={styles.summaryUsed}>
              {totalUsed} days used
            </Text>

            <Text style={styles.summaryRemaining}>
              {totalLeft} days remaining
            </Text>

            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${
                      totalQuota > 0
                        ? Math.min(100, (totalUsed / totalQuota) * 100)
                        : 0
                    }%`,
                    backgroundColor: COLORS.navy,
                  },
                ]}
              />
            </View>

            <Text style={styles.totalHint}>
              Out of {totalQuota} allocated days
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const CARD_WIDTH = (width - 68) / 2;

const styles = StyleSheet.create({
  container: {
    width: "100%",
    padding: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  headerHint: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
  },
  totalPill: {
    backgroundColor: COLORS.lavender,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  totalPillText: {
    color: COLORS.purple,
    fontSize: 11,
    fontWeight: "800",
  },
  loadingContainer: {
    height: 160,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadingText: {
    marginTop: 10,
    color: COLORS.muted,
    fontSize: 12,
  },
  errorContainer: {
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  errorTitle: {
    color: COLORS.red,
    fontWeight: "700",
    fontSize: 14,
  },
  errorText: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 6,
  },
  grid: {
    flexDirection: "column",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopWidth: 3,
  },
  totalCard: {
    borderTopColor: COLORS.navy,
    backgroundColor: "#F9FAFF",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 10,
    fontWeight: "800",
  },
  navyBadge: {
    backgroundColor: COLORS.lavender,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 999,
  },
  navyBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.navy,
  },
  cardTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.muted,
    textTransform: "uppercase",
  },
  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  detailLabel: {
    fontSize: 10,
    color: COLORS.muted,
  },
  usedValue: {
    fontSize: 14,
    fontWeight: "800",
    marginTop: 3,
  },
  rightDetail: {
    alignItems: "flex-end",
  },
  availableValue: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.text,
    marginTop: 3,
  },
  track: {
    height: 5,
    borderRadius: 999,
    backgroundColor: COLORS.lavender,
    overflow: "hidden",
    marginTop: 10,
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
  totalHint: {
    fontSize: 9,
    color: COLORS.muted,
    marginTop: 6,
  },
  summaryUsed: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 8,
  },
  summaryRemaining: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.muted,
    marginTop: 4,
  },
});

export default LeaveBalance;