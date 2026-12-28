
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StatusBar,
} from "react-native";

import {
  ArrowLeft,
  CalendarDays,
  FileText,
  User,
  Mail,
  Clock,
  CheckCircle2,
  XCircle,
  CalendarCheck,
  RefreshCw,
  ShieldCheck,
  ChevronRight,
  CalendarClock,
} from "lucide-react-native";

import {
  useNavigation,
  useRoute,
  useFocusEffect,
} from "@react-navigation/native";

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
  days?: number;
  employee?: {
    _id: string;
    name: string;
    email: string;
  };
}

const API_URL = "https://employ-trac.onrender.com";

const LeaveDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const { leaveId } = route.params as { leaveId: string };

  const [leave, setLeave] = useState<LeaveDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeaveDetail = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const token = await AsyncStorage.getItem("token");

        if (!token) {
          Alert.alert("Session Expired", "Please login again.", [
            {
              text: "OK",
              onPress: () => {
                (navigation as any).navigate("EmployeeLogin");
              },
            },
          ]);
          return;
        }

        const response = await fetch(`${API_URL}/leave/${leaveId}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch leave details");
        }

        if (data.success && data.data) {
          setLeave(data.data);
        } else {
          throw new Error(data.message || "Leave details not found");
        }
      } catch (error) {
        console.error("Leave detail error:", error);

        Alert.alert(
          "Error",
          (error as Error).message || "Failed to load leave details"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [leaveId, navigation]
  );

  useFocusEffect(
    useCallback(() => {
      fetchLeaveDetail(false);
    }, [fetchLeaveDetail])
  );

  const onRefresh = () => {
    fetchLeaveDetail(true);
  };

  const normalizeStatus = (status?: string) => {
    const value = (status || "pending").toLowerCase().trim();

    if (value === "approved") return "approved";
    if (value === "rejected") return "rejected";

    return "pending";
  };

  const getStatusColor = (status: string) => {
    switch (normalizeStatus(status)) {
      case "approved":
        return "#16A34A";
      case "rejected":
        return "#DC2626";
      default:
        return "#D97706";
    }
  };

  const getStatusBackground = (status: string) => {
    switch (normalizeStatus(status)) {
      case "approved":
        return "#DCFCE7";
      case "rejected":
        return "#FEE2E2";
      default:
        return "#FEF3C7";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (normalizeStatus(status)) {
      case "approved":
        return <CheckCircle2 size={16} color="#16A34A" />;
      case "rejected":
        return <XCircle size={16} color="#DC2626" />;
      default:
        return <Clock size={16} color="#D97706" />;
    }
  };

  const getLeaveType = (type: string) => {
    if (!type) return "Leave";

    return type
      .replace(/-/g, " - ")
      .replace(/([A-Z])/g, " $1")
      .replace(/\s+/g, " ")
      .trim();
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";

    const date = new Date(dateString);

    if (isNaN(date.getTime())) return "N/A";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const calculateLeaveDays = (
    startDate: string,
    endDate: string
  ) => {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      isNaN(start.getTime()) ||
      isNaN(end.getTime())
    ) {
      return 0;
    }

    const startDay = Date.UTC(
      start.getFullYear(),
      start.getMonth(),
      start.getDate()
    );

    const endDay = Date.UTC(
      end.getFullYear(),
      end.getMonth(),
      end.getDate()
    );

    return Math.max(
      0,
      Math.round((endDay - startDay) / 86400000) + 1
    );
  };

  const getDuration = () => {
    if (!leave) return 0;

    return typeof leave.days === "number"
      ? leave.days
      : calculateLeaveDays(leave.startDate, leave.endDate);
  };

  const getInitial = (name: string) => {
    return name?.trim()?.charAt(0)?.toUpperCase() || "E";
  };

  const getAppliedDate = () => {
    return leave ? formatDate(leave.createdAt) : "N/A";
  };

  const getUpdatedDate = () => {
    return leave ? formatDate(leave.updatedAt) : "N/A";
  };

  const Header = () => (
    <View className="flex-row items-center bg-white px-5 py-4 border-b border-[#F0EEFA]">
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
        className="w-11 h-11 rounded-2xl bg-[#F1EEFF] items-center justify-center"
      >
        <ArrowLeft size={22} color="#6B46FF" />
      </TouchableOpacity>

      <View className="flex-1 ml-4">
        <Text className="text-[19px] font-bold text-[#19162D]">
          Leave Details
        </Text>
        <Text className="text-xs text-[#9693A8] mt-0.5">
          Application information
        </Text>
      </View>

      <TouchableOpacity
        onPress={onRefresh}
        activeOpacity={0.7}
        className="w-11 h-11 rounded-2xl bg-[#F7F5FF] items-center justify-center"
      >
        <RefreshCw size={19} color="#6B46FF" />
      </TouchableOpacity>
    </View>
  );

  const SectionHeading = ({
    icon,
    title,
    subtitle,
  }: {
    icon: React.ReactNode;
    title: string;
    subtitle: string;
  }) => (
    <View className="flex-row items-center mb-5">
      <View className="w-11 h-11 rounded-2xl bg-[#F0ECFF] items-center justify-center">
        {icon}
      </View>

      <View className="ml-3 flex-1">
        <Text className="text-[16px] font-bold text-[#211D38]">
          {title}
        </Text>
        <Text className="text-xs text-[#9996AA] mt-1">
          {subtitle}
        </Text>
      </View>

      <ChevronRight size={17} color="#C4C0D5" />
    </View>
  );

  const InfoRow = ({
    label,
    value,
    last = false,
    valueColor,
  }: {
    label: string;
    value: string;
    last?: boolean;
    valueColor?: string;
  }) => (
    <View
      className={`flex-row items-center justify-between py-4 ${
        !last ? "border-b border-[#F1EFF7]" : ""
      }`}
    >
      <Text className="text-[13px] text-[#89869B]">
        {label}
      </Text>

      <Text
        className="text-[13px] font-semibold text-right flex-1 ml-4"
        style={{ color: valueColor || "#28243C" }}
      >
        {value}
      </Text>
    </View>
  );

  // Loading
  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F6F5FC]">
        <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />
        <Header />

        <View className="flex-1 items-center justify-center">
          <View className="w-16 h-16 rounded-3xl bg-[#EDE9FE] items-center justify-center">
            <ActivityIndicator size="large" color="#6B46FF" />
          </View>

          <Text className="text-[#302B49] font-semibold mt-5">
            Loading leave details
          </Text>

          <Text className="text-[#9693A8] text-xs mt-2">
            Please wait a moment...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // No data
  if (!leave) {
    return (
      <SafeAreaView className="flex-1 bg-[#F6F5FC]">
        <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />
        <Header />

        <View className="flex-1 justify-center items-center px-8">
          <View className="w-24 h-24 rounded-[30px] bg-[#EDE9FE] items-center justify-center">
            <FileText size={42} color="#7B61FF" />
          </View>

          <Text className="text-xl font-bold text-[#211D38] mt-6">
            Leave Not Found
          </Text>

          <Text className="text-[#89869B] text-sm text-center mt-2 leading-6">
            Unable to load this leave application. Please try again.
          </Text>

          <TouchableOpacity
            onPress={() => fetchLeaveDetail(false)}
            activeOpacity={0.85}
            className="flex-row items-center bg-[#6B46FF] px-7 py-4 rounded-2xl mt-7"
          >
            <RefreshCw size={17} color="#FFFFFF" />
            <Text className="text-white font-bold ml-2">
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const status = normalizeStatus(leave.status);
  const statusColor = getStatusColor(status);
  const employeeName = leave.employee?.name || "Employee";
  const employeeEmail = leave.employee?.email || "N/A";

  return (
    <SafeAreaView className="flex-1 bg-[#F6F5FC]">
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <Header />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 35 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#6B46FF"]}
            tintColor="#6B46FF"
          />
        }
      >
        {/* Hero Card */}
        <View className="mx-4 mt-5 rounded-[28px] overflow-hidden bg-[#6B46FF]">
          <View className="p-5">
            <View className="flex-row items-center justify-between">
              <View className="w-14 h-14 rounded-2xl bg-white/15 items-center justify-center border border-white/10">
                <CalendarDays size={29} color="#FFFFFF" />
              </View>

              <View
                className="flex-row items-center px-3.5 py-2 rounded-full"
                style={{
                  backgroundColor: getStatusBackground(status),
                }}
              >
                {getStatusIcon(status)}
                <Text
                  className="font-bold text-xs ml-2 capitalize"
                  style={{ color: statusColor }}
                >
                  {status}
                </Text>
              </View>
            </View>

            <Text className="text-white/65 text-[11px] font-bold tracking-[2px] mt-7">
              LEAVE APPLICATION
            </Text>

            <Text className="text-white text-[25px] font-extrabold mt-2">
              {getLeaveType(leave.leaveType)}
            </Text>

            <View className="flex-row items-center mt-5">
              <CalendarCheck size={17} color="#FFFFFF" />

              <Text className="text-white text-xs font-semibold ml-2 flex-shrink">
                {formatDate(leave.startDate)}
              </Text>

              <Text className="text-white/60 mx-2 text-xs">
                to
              </Text>

              <Text className="text-white text-xs font-semibold flex-shrink">
                {formatDate(leave.endDate)}
              </Text>
            </View>
          </View>

          <View className="bg-[#5735DF] px-5 py-4 flex-row items-center justify-between">
            <View>
              <Text className="text-white/65 text-xs font-medium">
                Total Leave Duration
              </Text>

              <View className="flex-row items-baseline mt-1">
                <Text className="text-white text-[27px] font-extrabold">
                  {getDuration()}
                </Text>
                <Text className="text-white/80 text-sm font-semibold ml-2">
                  Days
                </Text>
              </View>
            </View>

            <View className="w-12 h-12 rounded-2xl bg-white/15 items-center justify-center">
              <Clock size={24} color="#FFFFFF" />
            </View>
          </View>
        </View>

        {/* Quick Summary */}
        <View className="flex-row mx-4 mt-4">
          <View className="flex-1 bg-white rounded-2xl p-4 mr-2 border border-[#EFECF8]">
            <View className="w-9 h-9 rounded-xl bg-[#F0ECFF] items-center justify-center">
              <CalendarDays size={18} color="#6B46FF" />
            </View>

            <Text className="text-[11px] text-[#9996AA] mt-3">
              Applied On
            </Text>

            <Text className="text-[13px] text-[#28243C] font-bold mt-1">
              {formatDate(leave.createdAt)}
            </Text>
          </View>

          <View className="flex-1 bg-white rounded-2xl p-4 ml-2 border border-[#EFECF8]">
            <View className="w-9 h-9 rounded-xl bg-[#EEF2FF] items-center justify-center">
              <CalendarClock size={18} color="#5365D9" />
            </View>

            <Text className="text-[11px] text-[#9996AA] mt-3">
              Duration
            </Text>

            <Text className="text-[13px] text-[#28243C] font-bold mt-1">
              {getDuration()} Day(s)
            </Text>
          </View>
        </View>

        {/* Leave Information */}
        <View className="mx-4 mt-5 bg-white rounded-[24px] p-5 border border-[#EFECF8]">
          <SectionHeading
            icon={<FileText size={21} color="#6B46FF" />}
            title="Leave Information"
            subtitle="Application overview"
          />

          <InfoRow
            label="Leave Type"
            value={getLeaveType(leave.leaveType)}
          />

          <InfoRow
            label="Start Date"
            value={formatDate(leave.startDate)}
          />

          <InfoRow
            label="End Date"
            value={formatDate(leave.endDate)}
          />

          <InfoRow
            label="Duration"
            value={`${getDuration()} Day(s)`}
            valueColor="#6B46FF"
          />

          <View className="flex-row justify-between items-center pt-4">
            <Text className="text-[13px] text-[#89869B]">
              Current Status
            </Text>

            <View
              className="flex-row items-center px-3 py-2 rounded-xl"
              style={{
                backgroundColor: getStatusBackground(status),
              }}
            >
              {getStatusIcon(status)}
              <Text
                className="text-xs font-bold capitalize ml-1.5"
                style={{ color: statusColor }}
              >
                {status}
              </Text>
            </View>
          </View>
        </View>

        {/* Reason */}
        <View className="mx-4 mt-4 bg-white rounded-[24px] p-5 border border-[#EFECF8]">
          <SectionHeading
            icon={<FileText size={21} color="#5865D8" />}
            title="Reason for Leave"
            subtitle="Employee's explanation"
          />

          <View className="bg-[#F7F6FF] rounded-2xl p-4 border border-[#EFECFA]">
            <Text className="text-[#49455F] text-sm leading-6">
              {leave.reason?.trim() || "No reason provided."}
            </Text>
          </View>
        </View>

        {/* Employee Information */}
        <View className="mx-4 mt-4 bg-white rounded-[24px] p-5 border border-[#EFECF8]">
          <SectionHeading
            icon={<User size={21} color="#6B46FF" />}
            title="Employee Information"
            subtitle="Applicant details"
          />

          <View className="flex-row items-center py-3 border-b border-[#F1EFF7]">
            <View className="w-12 h-12 rounded-2xl bg-[#EDE9FE] items-center justify-center">
              <Text className="text-[#6B46FF] text-lg font-extrabold">
                {getInitial(employeeName)}
              </Text>
            </View>

            <View className="flex-1 ml-3">
              <Text className="text-[11px] text-[#9996AA]">
                Employee Name
              </Text>

              <Text className="text-[#28243C] font-bold mt-1">
                {employeeName}
              </Text>
            </View>

            <View className="bg-[#F0ECFF] rounded-xl px-2.5 py-1.5">
              <Text className="text-[#6B46FF] text-[10px] font-bold">
                EMPLOYEE
              </Text>
            </View>
          </View>

          <View className="flex-row items-center pt-4">
            <View className="w-11 h-11 rounded-2xl bg-[#F0ECFF] items-center justify-center">
              <Mail size={19} color="#6B46FF" />
            </View>

            <View className="flex-1 ml-3">
              <Text className="text-[11px] text-[#9996AA]">
                Email Address
              </Text>

              <Text
                className="text-[#28243C] font-semibold mt-1 text-sm"
                selectable
              >
                {employeeEmail}
              </Text>
            </View>
          </View>
        </View>

        {/* Submission Timeline */}
        <View className="mx-4 mt-4 bg-white rounded-[24px] p-5 border border-[#EFECF8]">
          <SectionHeading
            icon={<ShieldCheck size={21} color="#5865D8" />}
            title="Submission Details"
            subtitle="Application activity timeline"
          />

          <View className="flex-row">
            <View className="items-center mr-4">
              <View className="w-10 h-10 rounded-2xl bg-[#EDE9FE] items-center justify-center">
                <CalendarDays size={18} color="#6B46FF" />
              </View>

              <View className="w-[2px] h-12 bg-[#E9E5F5]" />
            </View>

            <View className="flex-1 pb-6">
              <Text className="text-[#28243C] font-bold text-sm">
                Application Submitted
              </Text>

              <Text className="text-[#9693A8] text-xs mt-1">
                {getAppliedDate()}
              </Text>

              <Text className="text-[#AAA7B9] text-xs mt-1">
                Leave request created successfully
              </Text>
            </View>
          </View>

          <View className="flex-row">
            <View className="items-center mr-4">
              <View className="w-10 h-10 rounded-2xl bg-[#EEF2FF] items-center justify-center">
                <RefreshCw size={18} color="#5865D8" />
              </View>
            </View>

            <View className="flex-1">
              <Text className="text-[#28243C] font-bold text-sm">
                Last Updated
              </Text>

              <Text className="text-[#9693A8] text-xs mt-1">
                {getUpdatedDate()}
              </Text>

              <Text className="text-[#AAA7B9] text-xs mt-1">
                Latest application record update
              </Text>
            </View>
          </View>
        </View>

        {/* Bottom Information */}
        <View className="mx-4 mt-4 mb-2 rounded-2xl bg-[#EDE9FE] border border-[#E3DDFB] p-4 flex-row items-start">
          <View className="w-9 h-9 rounded-xl bg-white items-center justify-center">
            <ShieldCheck size={19} color="#6B46FF" />
          </View>

          <View className="flex-1 ml-3">
            <Text className="text-[#49349F] font-bold text-sm">
              Application Information
            </Text>

            <Text className="text-[#6557A5] text-xs leading-5 mt-1">
              This is your leave application record. Its current status
              reflects the latest information available in the system.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default LeaveDetailScreen;
