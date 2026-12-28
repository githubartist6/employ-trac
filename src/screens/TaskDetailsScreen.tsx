
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
  TextInput,
  Platform,
  KeyboardAvoidingView,
  StatusBar,
} from "react-native";

import {
  ArrowLeft,
  FileText,
  Send,
  Calendar,
  User,
  Clock,
  Flag,
  MessageCircle,
  CheckCircle,
  AlertCircle,
  ClipboardList,
  CalendarDays,
  ShieldCheck,
} from "lucide-react-native";

import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface Comment {
  _id: string;
  author: {
    _id: string;
    name: string;
  };
  content: string;
  createdAt: string;
}

interface TaskDetail {
  _id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  assignedTo: {
    _id: string;
    name: string;
    role?: string;
    avatarUrl?: string;
    position?: string;
  } | null;
  createdBy: {
    _id: string;
    name: string;
    position?: string;
  };
  dueDate: string | null;
  progress: number;
  comments: Comment[];
  createdAt: string;
  updatedAt: string;
  images?: string[];
  difficulty?: string;
}

const API_URL = "https://employ-trac.onrender.com";

const TaskDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { taskId } = route.params as { taskId: string };

  const [task, setTask] = useState<TaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [comment, setComment] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  // Fetch Task Details
  const fetchTaskDetail = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Session Expired", "Please login again to continue.");
        (navigation as any).navigate("EmployeeLogin");
        return;
      }

      const response = await fetch(`${API_URL}/tasks/${taskId}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load task details.");
      }

      const result = await response.json();
      setTask(result.data || null);
    } catch (error) {
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to load task."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [taskId, navigation]);

  // Fetch Comments
  const fetchComments = useCallback(async () => {
    try {
      setLoadingComments(true);

      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const response = await fetch(`${API_URL}/tasks/${taskId}/comments`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result = await response.json();

        const commentData = Array.isArray(result)
          ? result
          : Array.isArray(result.data)
          ? result.data
          : [];

        setComments(commentData);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoadingComments(false);
    }
  }, [taskId]);

  useEffect(() => {
    fetchTaskDetail();
    fetchComments();
  }, [fetchTaskDetail, fetchComments]);

  // Refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchTaskDetail(), fetchComments()]);
  };

  // Submit Comment
  const submitComment = async () => {
    if (!comment.trim() || submittingComment) return;

    try {
      setSubmittingComment(true);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Error", "Please login again.");
        return;
      }

      const response = await fetch(`${API_URL}/tasks/${taskId}/comments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: comment.trim(),
        }),
      });

      if (response.ok) {
        setComment("");
        await fetchComments();
      } else {
        const errorText = await response.text();

        Alert.alert(
          "Error",
          `Failed to submit comment: ${response.status} - ${errorText}`
        );
      }
    } catch (error) {
      Alert.alert("Error", "Failed to submit comment.");
    } finally {
      setSubmittingComment(false);
    }
  };

  // Status Colors
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "done":
      case "completed":
        return "#6B46FF";
      case "in progress":
      case "in-progress":
        return "#3977D5";
      case "to do":
      case "todo":
      case "pending":
        return "#C18427";
      case "cancelled":
      case "canceled":
        return "#D94A55";
      default:
        return "#64748B";
    }
  };

  const getStatusBackground = (status: string) => {
    switch (status?.toLowerCase()) {
      case "done":
      case "completed":
        return "#F0ECFF";
      case "in progress":
      case "in-progress":
        return "#EDF4FF";
      case "to do":
      case "todo":
      case "pending":
        return "#FFF7E8";
      case "cancelled":
      case "canceled":
        return "#FFF0F0";
      default:
        return "#F1F3F6";
    }
  };

  // Priority Colors
  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "#D94A55";
      case "medium":
        return "#C18427";
      case "low":
        return "#3977D5";
      default:
        return "#64748B";
    }
  };

  const getPriorityBackground = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "#FFF0F0";
      case "medium":
        return "#FFF7E8";
      case "low":
        return "#EDF4FF";
      default:
        return "#F1F3F6";
    }
  };

  // Format Date
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "Not specified";

    const date = new Date(dateString);

    if (isNaN(date.getTime())) return "Invalid date";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const progress = Math.min(100, Math.max(0, Number(task?.progress) || 0));

  const isOverdue =
    !!task?.dueDate &&
    new Date(task.dueDate).getTime() < Date.now() &&
    !["done", "completed", "cancelled", "canceled"].includes(
      task.status?.toLowerCase()
    );

  const getInitial = (name?: string) => {
    return name?.trim()?.charAt(0)?.toUpperCase() || "?";
  };

  const statusColor = task ? getStatusColor(task.status) : "#6B46FF";
  const priorityColor = task
    ? getPriorityColor(task.priority)
    : "#64748B";

  const assignee = task?.assignedTo || null;
  const assignedName =
    assignee?.name || task?.createdBy?.name || "Unassigned";

  // Header
  const Header = () => (
    <View className="w-full h-[66px] bg-white flex-row items-center px-4 border-b border-[#ECEAF2]">
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
        className="w-10 h-10 rounded-xl bg-[#F3F0FF] items-center justify-center"
      >
        <ArrowLeft size={21} color="#6B46FF" />
      </TouchableOpacity>

      <View className="flex-1 min-w-0 ml-3">
        <Text
          numberOfLines={1}
          className="text-[18px] font-bold text-[#25233A]"
        >
          Task Details
        </Text>
        <Text
          numberOfLines={1}
          className="text-[11px] text-[#9693A4] mt-0.5"
        >
          Task information and activity
        </Text>
      </View>

      <View className="w-10 h-10 rounded-xl bg-[#F7F5FF] items-center justify-center ml-2">
        <ClipboardList size={19} color="#6B46FF" />
      </View>
    </View>
  );

  // Section Heading
  const SectionHeading = ({
    icon,
    title,
    subtitle,
  }: {
    icon: React.ReactNode;
    title: string;
    subtitle: string;
  }) => (
    <View className="flex-row items-center mb-5 w-full">
      <View className="w-10 h-10 rounded-xl bg-[#F0ECFF] items-center justify-center">
        {icon}
      </View>

      <View className="flex-1 min-w-0 ml-3">
        <Text className="text-[15px] font-bold text-[#28253D]">
          {title}
        </Text>
        <Text className="text-[11px] text-[#9996A7] mt-0.5">
          {subtitle}
        </Text>
      </View>
    </View>
  );

  // Information Row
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
      className={`w-full flex-row items-center justify-between py-4 ${
        !last ? "border-b border-[#F0EEF5]" : ""
      }`}
    >
      <Text className="text-[13px] text-[#898698] flex-shrink">
        {label}
      </Text>

      <Text
        numberOfLines={2}
        className="flex-1 min-w-0 ml-3 text-right text-[13px] font-semibold"
        style={{ color: valueColor || "#302D43" }}
      >
        {value}
      </Text>
    </View>
  );

  // Loading Screen
  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F6F5FA]" edges={["top", "left", "right"]}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#FFFFFF"
          translucent={false}
        />
        <Header />

        <View className="flex-1 items-center justify-center">
          <View className="w-16 h-16 rounded-2xl bg-[#EFEBFF] items-center justify-center">
            <ActivityIndicator size="large" color="#6B46FF" />
          </View>

          <Text className="mt-4 text-[#302D43] font-bold">
            Loading task details
          </Text>

          <Text className="text-xs text-[#9996A7] mt-1">
            Please wait a moment...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Task Not Found
  if (!task) {
    return (
      <SafeAreaView className="flex-1 bg-[#F6F5FA]" edges={["top", "left", "right"]}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#FFFFFF"
          translucent={false}
        />
        <Header />

        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 rounded-3xl bg-[#F0ECFF] items-center justify-center">
            <AlertCircle size={38} color="#6B46FF" />
          </View>

          <Text className="text-xl font-bold text-[#25233A] mt-5">
            Task Not Found
          </Text>

          <Text className="text-sm text-[#898698] text-center mt-2 leading-6">
            Unable to find this task. Please try again.
          </Text>

          <TouchableOpacity
            className="bg-[#6B46FF] px-7 py-3.5 rounded-xl mt-6"
            onPress={fetchTaskDetail}
            activeOpacity={0.85}
          >
            <Text className="text-white font-bold">Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-[#F6F5FA]"
      edges={["top", "left", "right"]}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
        translucent={false}
      />

      <Header />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <ScrollView
          className="flex-1 w-full"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 17,
            paddingBottom: 35,
            width: "100%",
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#6B46FF"
              colors={["#6B46FF", "#3977D5"]}
            />
          }
          keyboardShouldPersistTaps="handled"
        >
          {/* TASK HERO */}
          <View className="w-full rounded-[24px] overflow-hidden bg-[#5940D9] mb-4">
            <View className="p-5">
              <View className="w-full flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 min-w-0 mr-2">
                  <View className="w-11 h-11 rounded-xl bg-[#725CE0] items-center justify-center">
                    <ClipboardList size={23} color="#FFFFFF" />
                  </View>

                  <View className="ml-3 flex-1 min-w-0">
                    <Text className="text-white/70 text-[10px] font-bold tracking-[1.5px]">
                      WORK ITEM
                    </Text>
                    <Text className="text-white text-xs font-semibold mt-1">
                      #{task._id.slice(-6).toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View
                  className="flex-row items-center rounded-full px-3 py-2 flex-shrink"
                  style={{
                    backgroundColor: getStatusBackground(task.status),
                    maxWidth: "55%",
                  }}
                >
                  <View
                    className="w-1.5 h-1.5 rounded-full mr-2"
                    style={{ backgroundColor: statusColor }}
                  />
                  <Text
                    numberOfLines={1}
                    className="text-[11px] font-bold flex-shrink"
                    style={{ color: statusColor }}
                  >
                    {task.status}
                  </Text>
                </View>
              </View>

              <Text className="text-white text-[23px] font-extrabold leading-8 mt-7">
                {task.title}
              </Text>

              <View className="flex-row items-center mt-4">
                <CalendarDays size={15} color="#E4DEFF" />
                <Text className="text-white/85 text-xs ml-2">
                  Created on {formatDate(task.createdAt)}
                </Text>
              </View>
            </View>

            <View className="bg-[#4930BF] px-5 py-4 flex-row items-center justify-between">
              <View className="flex-1 min-w-0 mr-2">
                <Text className="text-white/65 text-[11px] font-medium">
                  Task Priority
                </Text>
                <Text className="text-white text-base font-bold mt-1">
                  {task.priority || "Not specified"}
                </Text>
              </View>

              <View
                className="flex-row items-center px-3 py-2 rounded-xl flex-shrink"
                style={{
                  backgroundColor: getPriorityBackground(task.priority),
                }}
              >
                <Flag size={15} color={priorityColor} />
                <Text
                  className="text-xs font-bold ml-2"
                  style={{ color: priorityColor }}
                >
                  {task.priority || "Normal"}
                </Text>
              </View>
            </View>
          </View>

          {/* TASK OVERVIEW */}
          <View className="w-full bg-white rounded-[22px] p-5 mb-4 border border-[#ECEAF2]">
            <SectionHeading
              icon={<FileText size={19} color="#6B46FF" />}
              title="Task Overview"
              subtitle="Description and important information"
            />

            <Text className="text-[13px] text-[#575468] leading-[23px]">
              {task.description || "No description provided."}
            </Text>

            <View className="h-px bg-[#F0EEF5] my-5" />

            <View className="w-full flex-row">
              <View className="flex-1 min-w-0 mr-2 bg-[#FAF9FC] border border-[#F0EEF5] rounded-2xl p-3.5">
                <View className="w-9 h-9 rounded-xl bg-[#F0ECFF] items-center justify-center">
                  <Flag size={17} color={priorityColor} />
                </View>

                <Text className="text-[11px] text-[#9693A4] mt-3">
                  Priority
                </Text>

                <Text
                  numberOfLines={2}
                  className="text-sm font-bold mt-1"
                  style={{ color: priorityColor }}
                >
                  {task.priority || "Not specified"}
                </Text>
              </View>

              <View className="flex-1 min-w-0 ml-2 bg-[#FAF9FC] border border-[#F0EEF5] rounded-2xl p-3.5">
                <View className="w-9 h-9 rounded-xl bg-[#EDF3FF] items-center justify-center">
                  <Calendar size={17} color="#3977D5" />
                </View>

                <Text className="text-[11px] text-[#9693A4] mt-3">
                  Due Date
                </Text>

                <Text
                  numberOfLines={2}
                  className="text-sm font-bold mt-1"
                  style={{
                    color: isOverdue ? "#D94A55" : "#302D43",
                  }}
                >
                  {formatDate(task.dueDate)}
                </Text>
              </View>
            </View>

            {isOverdue && (
              <View className="flex-row items-center bg-[#FFF1F1] border border-[#FBE0E0] rounded-xl p-3 mt-4">
                <AlertCircle size={17} color="#D94A55" />
                <Text className="flex-1 text-[#C94A55] text-xs font-semibold ml-2">
                  This task is overdue.
                </Text>
              </View>
            )}
          </View>

          {/* TASK INFORMATION */}
          <View className="w-full bg-white rounded-[22px] p-5 mb-4 border border-[#ECEAF2]">
            <SectionHeading
              icon={<CalendarDays size={19} color="#6B46FF" />}
              title="Task Information"
              subtitle="Schedule and task details"
            />

            <InfoRow
              label="Created On"
              value={formatDate(task.createdAt)}
            />

            <InfoRow
              label="Due Date"
              value={formatDate(task.dueDate)}
              valueColor={isOverdue ? "#D94A55" : undefined}
            />

            <InfoRow
              label="Priority"
              value={task.priority || "Not specified"}
              valueColor={priorityColor}
            />

            <InfoRow
              label="Difficulty"
              value={task.difficulty || "Not specified"}
            />

            <InfoRow
              label="Current Status"
              value={task.status}
              valueColor={statusColor}
              last
            />
          </View>

          {/* ASSIGNED EMPLOYEE */}
          <View className="w-full bg-white rounded-[22px] p-5 mb-4 border border-[#ECEAF2]">
            <SectionHeading
              icon={<User size={19} color="#6B46FF" />}
              title="Assigned Employee"
              subtitle="Person responsible for this task"
            />

            <View className="w-full flex-row items-center bg-[#FAF9FC] rounded-2xl border border-[#F0EEF5] p-3">
              <View className="w-[54px] h-[54px] rounded-2xl bg-[#EDE9FE] items-center justify-center overflow-hidden">
                {assignee?.avatarUrl ? (
                  <Image
                    source={{ uri: assignee.avatarUrl }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-xl font-extrabold text-[#6B46FF]">
                    {getInitial(assignedName)}
                  </Text>
                )}
              </View>

              <View className="flex-1 min-w-0 ml-3">
                <Text
                  numberOfLines={1}
                  className="text-[14px] font-bold text-[#28253D]"
                >
                  {assignedName}
                </Text>

                <Text
                  numberOfLines={1}
                  className="text-xs text-[#9693A4] mt-1"
                >
                  {assignee?.position ||
                    assignee?.role ||
                    task.createdBy?.position ||
                    "Employee"}
                </Text>

                <Text className="text-[10px] text-[#6B46FF] font-semibold mt-1.5">
                  {assignee ? "Assigned employee" : "Task creator"}
                </Text>
              </View>

              <CheckCircle size={19} color="#6B46FF" />
            </View>
          </View>

          {/* TASK PROGRESS */}
          <View className="w-full bg-white rounded-[22px] p-5 mb-4 border border-[#ECEAF2]">
            <View className="w-full flex-row items-center mb-5">
              <View className="flex-1 min-w-0">
                <SectionHeading
                  icon={<Clock size={19} color="#3977D5" />}
                  title="Task Progress"
                  subtitle="Overall completion"
                />
              </View>

              <Text className="text-[21px] font-extrabold text-[#6B46FF] ml-2">
                {progress}%
              </Text>
            </View>

            {/* Fixed Progress Bar */}
            <View
              className="w-full h-2.5 rounded-full bg-[#EEEAF8] overflow-hidden"
              style={{ alignSelf: "stretch" }}
            >
              <View
                className="h-full rounded-full bg-[#6B46FF]"
                style={{
                  width: `${progress}%`,
                  maxWidth: "100%",
                }}
              />
            </View>

            <View className="w-full flex-row items-center justify-between mt-3">
              <Text className="text-[11px] text-[#9693A4]">
                Completion
              </Text>

              <Text className="text-[11px] font-bold text-[#6B46FF]">
                {progress === 100 ? "Completed" : `${progress}% completed`}
              </Text>
            </View>
          </View>

          {/* COMMENTS */}
          <View className="w-full bg-white rounded-[22px] p-5 mb-4 border border-[#ECEAF2]">
            <View className="w-full flex-row items-center justify-between mb-5">
              <View className="flex-row items-center flex-1 min-w-0">
                <View className="w-10 h-10 rounded-xl bg-[#F0ECFF] items-center justify-center">
                  <MessageCircle size={19} color="#6B46FF" />
                </View>

                <View className="ml-3 flex-1 min-w-0">
                  <Text className="text-[15px] font-bold text-[#28253D]">
                    Comments
                  </Text>
                  <Text className="text-[11px] text-[#9693A4] mt-0.5">
                    Task discussion
                  </Text>
                </View>
              </View>

              <View className="bg-[#F0ECFF] px-3 py-1.5 rounded-lg ml-2">
                <Text className="text-xs font-bold text-[#6B46FF]">
                  {comments.length}
                </Text>
              </View>
            </View>

            {loadingComments ? (
              <View className="py-7 items-center">
                <ActivityIndicator size="small" color="#6B46FF" />
                <Text className="text-xs text-[#9693A4] mt-2">
                  Loading comments...
                </Text>
              </View>
            ) : comments.length > 0 ? (
              <View className="w-full">
                {comments.map((item) => (
                  <View
                    key={item._id}
                    className="w-full flex-row items-start py-4 border-b border-[#F0EEF5]"
                  >
                    <View className="w-10 h-10 rounded-xl bg-[#EDE9FE] items-center justify-center">
                      <Text className="text-[#6B46FF] font-extrabold text-base">
                        {getInitial(item.author?.name)}
                      </Text>
                    </View>

                    <View className="flex-1 min-w-0 ml-3">
                      <View className="w-full flex-row items-center justify-between flex-wrap">
                        <Text className="text-[13px] font-bold text-[#302D43]">
                          {item.author?.name || "Unknown"}
                        </Text>

                        <Text className="text-[10px] text-[#A09DAD]">
                          {formatDate(item.createdAt)}
                        </Text>
                      </View>

                      <Text className="text-[13px] text-[#625F72] leading-5 mt-2">
                        {item.content}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View className="w-full items-center py-7 bg-[#FAF9FC] rounded-2xl border border-[#F0EEF5]">
                <View className="w-12 h-12 rounded-2xl bg-[#F0ECFF] items-center justify-center">
                  <MessageCircle size={22} color="#8B79D9" />
                </View>

                <Text className="text-sm font-bold text-[#302D43] mt-3">
                  No comments yet
                </Text>

                <Text className="text-xs text-[#9693A4] mt-1 text-center px-4">
                  Start a discussion about this task.
                </Text>
              </View>
            )}

            <View className="h-px bg-[#F0EEF5] my-5" />

            <Text className="text-sm font-bold text-[#302D43] mb-3">
              Add a comment
            </Text>

            <View className="w-full flex-row items-end bg-[#FAF9FC] rounded-2xl border border-[#EAE7F1] p-2">
              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Write your comment..."
                placeholderTextColor="#A5A2B0"
                className="flex-1 min-w-0 text-[13px] text-[#302D43] px-3 py-3"
                style={{
                  minHeight: 46,
                  maxHeight: 110,
                  textAlignVertical: "top",
                }}
                multiline
                maxLength={1000}
              />

              <TouchableOpacity
                className={`w-11 h-11 rounded-xl items-center justify-center ml-2 ${
                  !comment.trim() || submittingComment
                    ? "bg-[#C7C1D9]"
                    : "bg-[#6B46FF]"
                }`}
                onPress={submitComment}
                disabled={submittingComment || !comment.trim()}
                activeOpacity={0.8}
              >
                {submittingComment ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={17} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            <Text className="text-right text-[10px] text-[#A5A2B0] mt-2">
              {comment.length}/1000 characters
            </Text>
          </View>

          {/* FOOTER NOTE */}
          <View className="w-full flex-row items-start bg-[#EFECFF] border border-[#E5DFFC] rounded-2xl p-4 mb-2">
            <ShieldCheck size={19} color="#6B46FF" />

            <View className="flex-1 min-w-0 ml-3">
              <Text className="text-[12px] font-bold text-[#49349F]">
                Task Information
              </Text>

              <Text className="text-[11px] text-[#6D61A7] leading-5 mt-1">
                This screen displays the latest available task information
                and discussion activity.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default TaskDetailsScreen;
