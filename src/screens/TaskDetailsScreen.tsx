
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
  TextInput,
  Platform,
  KeyboardAvoidingView,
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

  const fetchTaskDetail = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert(
          "Session Expired",
          "Please login again to continue."
        );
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
      setTask(result.data);
    } catch (error) {
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to load task."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [taskId]);

  const fetchComments = useCallback(async () => {
    try {
      setLoadingComments(true);

      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        `${API_URL}/tasks/${taskId}/comments`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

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

  const onRefresh = () => {
    setRefreshing(true);
    fetchTaskDetail();
    fetchComments();
  };

  const submitComment = async () => {
    if (!comment.trim() || submittingComment) return;

    try {
      setSubmittingComment(true);

      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert("Error", "Please login again.");
        return;
      }

      const response = await fetch(
        `${API_URL}/tasks/${taskId}/comments`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content: comment.trim(),
          }),
        }
      );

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

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "done":
      case "completed":
        return "#7B61FF";

      case "in progress":
      case "in-progress":
        return "#3B82F6";

      case "to do":
      case "todo":
      case "pending":
        return "#F59E0B";

      case "cancelled":
      case "canceled":
        return "#EF4444";

      default:
        return "#64748B";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "#EF4444";

      case "medium":
        return "#F59E0B";

      case "low":
        return "#3B82F6";

      default:
        return "#64748B";
    }
  };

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

  const progress = Math.min(
    100,
    Math.max(0, Number(task?.progress) || 0)
  );

  const isOverdue =
    !!task?.dueDate &&
    new Date(task.dueDate).getTime() < Date.now() &&
    !["done", "completed", "cancelled"].includes(
      task.status?.toLowerCase()
    );

  const getInitial = (name?: string) => {
    return name?.trim()?.charAt(0)?.toUpperCase() || "?";
  };

  const renderComment = (item: Comment) => (
    <View key={item._id} style={styles.commentItem}>
      <View style={styles.commentAvatar}>
        <Text style={styles.commentInitial}>
          {getInitial(item.author?.name)}
        </Text>
      </View>

      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <Text style={styles.commentAuthor}>
            {item.author?.name || "Unknown"}
          </Text>

          <Text style={styles.commentDate}>
            {formatDate(item.createdAt)}
          </Text>
        </View>

        <Text style={styles.commentText}>
          {item.content}
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={21} color="#7B61FF" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Task Details</Text>
          <View style={styles.headerRight} />
        </View>

        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7B61FF" />
          <Text style={styles.loadingText}>
            Loading task details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!task) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={21} color="#7B61FF" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Task Details</Text>
          <View style={styles.headerRight} />
        </View>

        <View style={styles.errorContainer}>
          <AlertCircle size={45} color="#EF4444" />

          <Text style={styles.errorTitle}>
            Task Not Found
          </Text>

          <Text style={styles.errorText}>
            Unable to find this task. Please try again.
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchTaskDetail}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusColor = getStatusColor(task.status);
  const priorityColor = getPriorityColor(task.priority);

  const assignee = task.assignedTo || null;
  const assignedName =
    assignee?.name || task.createdBy?.name || "Unassigned";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={21} color="#7B61FF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Task Details</Text>

        <View style={styles.headerRight}>
          <ClipboardIcon />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#7B61FF"
              colors={["#7B61FF", "#3B82F6"]}
            />
          }
          keyboardShouldPersistTaps="handled"
        >
          {/* Task Heading */}
          <View style={styles.taskHeading}>
            <View style={styles.taskTitleContainer}>
              <View style={styles.taskIcon}>
                <FileText size={23} color="#7B61FF" />
              </View>

              <View style={styles.taskTitleContent}>
                <Text style={styles.taskTitle}>
                  {task.title}
                </Text>

                <Text style={styles.createdText}>
                  Created on {formatDate(task.createdAt)}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: `${statusColor}18`,
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: statusColor },
                ]}
              />

              <Text
                style={[
                  styles.statusText,
                  { color: statusColor },
                ]}
              >
                {task.status}
              </Text>
            </View>
          </View>

          {/* Description Card */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <FileText size={18} color="#7B61FF" />
              </View>

              <Text style={styles.sectionTitle}>
                Task Description
              </Text>
            </View>

            <Text style={styles.descriptionText}>
              {task.description || "No description provided."}
            </Text>

            <View style={styles.divider} />

            {/* Priority */}
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <View style={styles.infoIcon}>
                  <Flag size={17} color={priorityColor} />
                </View>

                <View>
                  <Text style={styles.metaLabel}>Priority</Text>

                  <Text
                    style={[
                      styles.infoValue,
                      { color: priorityColor },
                    ]}
                  >
                    {task.priority || "Not specified"}
                  </Text>
                </View>
              </View>

              <View style={styles.infoItem}>
                <View style={styles.infoIcon}>
                  <Calendar size={17} color="#3B82F6" />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.metaLabel}>Due Date</Text>

                  <Text
                    style={[
                      styles.infoValue,
                      isOverdue && { color: "#EF4444" },
                    ]}
                  >
                    {formatDate(task.dueDate)}
                  </Text>
                </View>
              </View>
            </View>

            {isOverdue && (
              <View style={styles.overdueBox}>
                <AlertCircle size={16} color="#EF4444" />

                <Text style={styles.overdueText}>
                  This task is overdue.
                </Text>
              </View>
            )}
          </View>

          {/* Assigned Employee */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <User size={18} color="#7B61FF" />
              </View>

              <Text style={styles.sectionTitle}>
                Assigned Employee
              </Text>
            </View>

            <View style={styles.assigneeRow}>
              <View style={styles.avatar}>
                {assignee?.avatarUrl ? (
                  <Image
                    source={{ uri: assignee.avatarUrl }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <Text style={styles.avatarInitial}>
                    {getInitial(assignedName)}
                  </Text>
                )}
              </View>

              <View style={styles.assigneeText}>
                <Text style={styles.assigneeName}>
                  {assignedName}
                </Text>

                <Text style={styles.assigneeRole}>
                  {assignee?.position ||
                    assignee?.role ||
                    task.createdBy?.position ||
                    "Employee"}
                </Text>
              </View>

              <View style={styles.assignedBadge}>
                <CheckCircle size={15} color="#7B61FF" />
                <Text style={styles.assignedBadgeText}>
                  Assigned
                </Text>
              </View>
            </View>
          </View>

          {/* Progress Card */}
          <View style={styles.card}>
            <View style={styles.progressHeader}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionIcon}>
                  <Clock size={18} color="#3B82F6" />
                </View>

                <Text style={styles.sectionTitle}>
                  Task Progress
                </Text>
              </View>

              <Text style={styles.progressPercentage}>
                {progress}%
              </Text>
            </View>

            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBar,
                  { width: `${progress}%` },
                ]}
              />
            </View>

            <View style={styles.progressFooter}>
              <Text style={styles.progressHint}>
                Overall completion
              </Text>

              <Text style={styles.progressHint}>
                {progress === 100 ? "Completed" : "In progress"}
              </Text>
            </View>
          </View>

          {/* Comments Card */}
          <View style={styles.card}>
            <View style={styles.commentsTitleRow}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionIcon}>
                  <MessageCircle size={18} color="#7B61FF" />
                </View>

                <Text style={styles.sectionTitle}>
                  Comments
                </Text>
              </View>

              <View style={styles.commentCount}>
                <Text style={styles.commentCountText}>
                  {comments.length}
                </Text>
              </View>
            </View>

            {loadingComments ? (
              <ActivityIndicator
                size="small"
                color="#7B61FF"
                style={{ marginVertical: 20 }}
              />
            ) : comments.length > 0 ? (
              <View style={styles.commentsList}>
                {comments.map(renderComment)}
              </View>
            ) : (
              <View style={styles.emptyComments}>
                <MessageCircle size={30} color="#A78BFA" />

                <Text style={styles.emptyCommentTitle}>
                  No comments yet
                </Text>

                <Text style={styles.emptyCommentText}>
                  Start a conversation about this task.
                </Text>
              </View>
            )}

            <View style={styles.commentDivider} />

            <Text style={styles.inputLabel}>
              Add a comment
            </Text>

            <View style={styles.commentBox}>
              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Write your comment here..."
                placeholderTextColor="#9CA3AF"
                style={styles.commentInput}
                multiline
                maxLength={1000}
                textAlignVertical="top"
              />

              <TouchableOpacity
                style={[
                  styles.sendButton,
                  (!comment.trim() || submittingComment) &&
                    styles.sendButtonDisabled,
                ]}
                onPress={submitComment}
                disabled={
                  submittingComment || !comment.trim()
                }
                activeOpacity={0.8}
              >
                {submittingComment ? (
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />
                ) : (
                  <Send size={18} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.characterCount}>
              {comment.length}/1000 characters
            </Text>
          </View>

          <View style={{ height: 25 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const ClipboardIcon = () => (
  <View style={styles.headerIcon}>
    <FileText size={19} color="#7B61FF" />
  </View>
);

const shadow = Platform.select({
  ios: {
    shadowColor: "#312E81",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
  },
  android: {
    elevation: 3,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F3FF",
  },

  keyboardContainer: {
    flex: 1,
  },

  header: {
    height: 60,
    paddingHorizontal: 18,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#EDE9FE",
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#F3F0FF",
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "800",
    color: "#312E81",
  },

  headerRight: {
    width: 40,
    alignItems: "flex-end",
  },

  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#F3F0FF",
    alignItems: "center",
    justifyContent: "center",
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 20,
    width: "100%",
    maxWidth: 850,
    alignSelf: "center",
  },

  taskHeading: {
    marginBottom: 16,
  },

  taskTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },

  taskIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  taskTitleContent: {
    flex: 1,
  },

  taskTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#1E1B4B",
    lineHeight: 28,
  },

  createdText: {
    marginTop: 5,
    fontSize: 12,
    color: "#8B8BA7",
    fontWeight: "500",
  },

  statusPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 30,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    marginRight: 7,
  },

  statusText: {
    fontSize: 12,
    fontWeight: "800",
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#EDE9FE",
    ...shadow,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: "#F3F0FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#312E81",
  },

  descriptionText: {
    marginTop: 13,
    fontSize: 14,
    lineHeight: 23,
    color: "#52526D",
  },

  divider: {
    height: 1,
    backgroundColor: "#F0EDFA",
    marginVertical: 17,
  },

  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },

  infoItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#F3F0FF",
    alignItems: "center",
    justifyContent: "center",
  },

  metaLabel: {
    fontSize: 11,
    color: "#9898AD",
    fontWeight: "600",
    marginBottom: 4,
  },

  infoValue: {
    fontSize: 13,
    fontWeight: "800",
    color: "#312E81",
  },

  overdueBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 11,
    marginTop: 15,
    gap: 8,
  },

  overdueText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#EF4444",
  },

  assigneeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 15,
  },

  avatar: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 15,
  },

  avatarInitial: {
    fontSize: 21,
    fontWeight: "800",
    color: "#7B61FF",
  },

  assigneeText: {
    flex: 1,
    marginLeft: 12,
  },

  assigneeName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1E1B4B",
  },

  assigneeRole: {
    marginTop: 4,
    fontSize: 12,
    color: "#8B8BA7",
  },

  assignedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F0FF",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 5,
  },

  assignedBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#7B61FF",
  },

  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  progressPercentage: {
    fontSize: 20,
    fontWeight: "900",
    color: "#7B61FF",
  },

  progressBarContainer: {
    height: 10,
    backgroundColor: "#EDE9FE",
    borderRadius: 20,
    overflow: "hidden",
    marginTop: 18,
  },

  progressBar: {
    height: "100%",
    backgroundColor: "#7B61FF",
    borderRadius: 20,
  },

  progressFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },

  progressHint: {
    fontSize: 11,
    color: "#9292AA",
    fontWeight: "600",
  },

  commentsTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  commentCount: {
    minWidth: 27,
    height: 27,
    paddingHorizontal: 7,
    borderRadius: 20,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
  },

  commentCountText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#7B61FF",
  },

  commentsList: {
    marginTop: 15,
  },

  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    backgroundColor: "#FAF9FF",
    borderRadius: 13,
    marginBottom: 10,
  },

  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
  },

  commentInitial: {
    fontSize: 15,
    fontWeight: "800",
    color: "#7B61FF",
  },

  commentContent: {
    flex: 1,
    marginLeft: 10,
  },

  commentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 6,
  },

  commentAuthor: {
    fontSize: 13,
    fontWeight: "800",
    color: "#312E81",
  },

  commentDate: {
    fontSize: 10,
    color: "#A0A0B5",
  },

  commentText: {
    fontSize: 13,
    lineHeight: 20,
    color: "#52526D",
  },

  emptyComments: {
    alignItems: "center",
    paddingVertical: 27,
  },

  emptyCommentTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#312E81",
    marginTop: 10,
  },

  emptyCommentText: {
    fontSize: 12,
    color: "#9292AA",
    marginTop: 5,
    textAlign: "center",
  },

  commentDivider: {
    height: 1,
    backgroundColor: "#F0EDFA",
    marginVertical: 17,
  },

  inputLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#312E81",
    marginBottom: 10,
  },

  commentBox: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "#FAF9FF",
    borderWidth: 1,
    borderColor: "#E5E0FA",
    borderRadius: 14,
    padding: 8,
  },

  commentInput: {
    flex: 1,
    minHeight: 45,
    maxHeight: 110,
    fontSize: 13,
    color: "#312E81",
    paddingHorizontal: 9,
    paddingVertical: 10,
  },

  sendButton: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: "#7B61FF",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 7,
  },

  sendButtonDisabled: {
    backgroundColor: "#BDB5D9",
  },

  characterCount: {
    textAlign: "right",
    fontSize: 10,
    color: "#A0A0B5",
    marginTop: 7,
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 12,
    color: "#7B61FF",
    fontSize: 13,
    fontWeight: "600",
  },

  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },

  errorTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#312E81",
    marginTop: 15,
  },

  errorText: {
    fontSize: 13,
    color: "#8B8BA7",
    textAlign: "center",
    marginTop: 7,
  },

  retryButton: {
    backgroundColor: "#7B61FF",
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 13,
  },
});

export default TaskDetailsScreen;
