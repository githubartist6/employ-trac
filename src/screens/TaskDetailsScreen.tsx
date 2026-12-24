import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
  Dimensions,
  TextInput,
  Platform,
} from "react-native";
import {
  ArrowLeft,
  Clipboard,
  FileText,
  User,
  Calendar,
  Send,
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

const { width } = Dimensions.get("window");
const CARD_PADDING = 20;
const IMAGE_CARD_WIDTH = width - CARD_PADDING * 2;

const TaskDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { taskId } = route.params as { taskId: string };
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    fetchTaskDetail();
    fetchComments();
  }, []);

  const fetchTaskDetail = async () => {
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
        `https://employ-trac.onrender.com/tasks/${taskId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch task details");
      }

      const data = await response.json();
      setTask(data.data);
    } catch (error) {
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to load task details"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchComments = async () => {
    try {
      setLoadingComments(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}/comments`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setComments(data);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoadingComments(false);
    }
  };

  const submitComment = async () => {
    if (!comment.trim()) return;

    try {
      setSubmittingComment(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}/comments`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: comment.trim() }),
        }
      );

      if (response.ok) {
        setComment("");
        fetchComments(); // Refresh comments
      } else {
        const errorText = await response.text();
        console.error("Failed to submit comment:", response.status, errorText);
        Alert.alert(
          "Error",
          `Failed to submit comment: ${response.status} - ${errorText}`
        );
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
      Alert.alert("Error", "Failed to submit comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchTaskDetail();
    fetchComments();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Done":
        return "#2E7D32";
      case "In Progress":
        return "#6C5CE7";
      case "To Do":
        return "#1976D2";
      default:
        return "#616161";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "#D32F2F";
      case "Medium":
        return "#F9A825";
      case "Low":
        return "#2E7D32";
      default:
        return "#616161";
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "Date not available";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Invalid date";
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={22} color="#2E7D32" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Task Details</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      </SafeAreaView>
    );
  }

  if (!task) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={22} color="#2E7D32" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Task Details</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Task not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const images = task.images && task.images.length ? task.images : [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <ArrowLeft size={22} color="#2E7D32" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Task Details</Text>
      </View>

      <FlatList
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        data={[{ id: "task-content" }]}
        keyExtractor={(item) => item.id}
        renderItem={() => (
          <View style={styles.content}>
            <View style={styles.topRow}>
              <View style={styles.titleBlock}>
                <Text style={styles.taskTitle}>{task.title}</Text>
                <Text style={styles.createdText}>
                  Created {formatDate(task.createdAt)}
                </Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  { backgroundColor: getStatusColor(task.status) + "20" },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    { color: getStatusColor(task.status) },
                  ]}
                >
                  {task.status}
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <FileText size={18} color="#1976D2" />
                <Text style={styles.sectionTitle}>Description</Text>
              </View>
              <Text style={styles.descriptionText}>
                {task.description || "No description provided."}
              </Text>

              <View style={styles.rowSplit}>
                <View style={styles.metaBox}>
                  <Text style={styles.metaLabel}>Priority</Text>
                  <View
                    style={[
                      styles.chip,
                      {
                        backgroundColor: getPriorityColor(task.priority) + "22",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: getPriorityColor(task.priority) },
                      ]}
                    >
                      {task.priority}
                    </Text>
                  </View>
                </View>
                {/*//todo: Dificulty level */}
                {/* <View style={styles.metaBox}>
                  <Text style={styles.metaLabel}>Difficulty</Text>
                  <View style={styles.difficultyRow}>
                    <View
                      style={[
                        styles.difficultyIcon,
                        { backgroundColor: "#E7F6EA" },
                      ]}
                    >
                      <Text style={styles.difficultyEmoji}>🙂</Text>
                    </View>
                    <Text style={styles.difficultyText} numberOfLines={1} ellipsizeMode="tail">
                      {task.difficulty || "Very Easy (Less Than a Day)"}
                    </Text>
                  </View>
                </View> */}
              </View>

              <View style={styles.divider} />

              <View style={styles.assigneeRow}>
                <View style={styles.avatar}>
                  {task.assignedTo?.avatarUrl ? (
                    <Image
                      source={{ uri: task.assignedTo.avatarUrl }}
                      style={styles.avatarImage}
                    />
                  ) : (
                    <Text style={styles.avatarInitial}>
                      {(task.assignedTo?.name || "A").charAt(0)}
                    </Text>
                  )}
                </View>
                <View style={styles.assigneeText}>
                  <Text style={styles.assigneeName}>
                    {task.assignedTo?.name ? `${task.assignedTo.name} - ${task.assignedTo.position || "No Position"}` : task.createdBy?.name ? `${task.createdBy.name} - ${task.createdBy.position || "No Position"}` : "Unassigned"}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.progressSection}>
                <View style={styles.progressHeader}>
                  <Text style={styles.progressLabel}>Progress</Text>
                  <Text style={styles.progressPercentage}>{task.progress || 0}%</Text>
                </View>
                <View style={styles.progressBarContainer}>
                  <View style={[styles.progressBar, { width: `${task.progress || 0}%` }]} />
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitleSmall}>
                Comments ({comments.length})
              </Text>
              {loadingComments ? (
                <ActivityIndicator
                  size="small"
                  color="#6C5CE7"
                  style={styles.loadingComments}
                />
              ) : (
                <FlatList
                  data={comments}
                  keyExtractor={(item) => item._id}
                  renderItem={({ item }) => (
                    <View style={styles.commentItem}>
                      <View style={styles.commentAvatar}>
                        <Text style={styles.commentInitial}>
                          {item.author?.name
                            ? item.author.name.charAt(0).toUpperCase()
                            : "?"}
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
                        <Text style={styles.commentText}>{item.content}</Text>
                      </View>
                    </View>
                  )}
                  style={styles.commentsList}
                  showsVerticalScrollIndicator={false}
                />
              )}
              <View style={styles.commentBox}>
                <View style={styles.commentAvatar}>
                  {/* <Text style={styles.commentInitial}>Y</Text> */}
                </View>
                <TextInput
                  value={comment}
                  onChangeText={setComment}
                  placeholder="Write a comment..."
                  placeholderTextColor="#9E9E9E"
                  style={styles.commentInput}
                  multiline
                />
                <TouchableOpacity
                  style={[
                    styles.sendButton,
                    submittingComment && styles.sendButtonDisabled,
                  ]}
                  onPress={submitComment}
                  disabled={submittingComment || !comment.trim()}
                >
                  {submittingComment ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Send size={18} color="#fff" />
                  )}
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ height: 40 }} />
          </View>
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </SafeAreaView>
  );
};

const shadow = Platform.select({
  ios: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  android: {
    elevation: 6,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#E9F7F4",
  },
  headerBar: {
    backgroundColor: "#ffffff",
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 0,
  },
  backButton: {
    marginRight: 8,
    padding: 6,
    borderRadius: 8,
    backgroundColor: "#F6FFFB",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1B5E20",
    flex: 1,
    textAlign: "center",
    marginRight: 36,
  },
  scrollContainer: {
    flex: 1,
  },
  content: {
    padding: CARD_PADDING,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  titleBlock: {
    flex: 1,
    paddingRight: 12,
  },
  taskTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F1720",
  },
  createdText: {
    marginTop: 6,
    color: "#6B7280",
    fontSize: 13,
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  statusText: {
    fontSize: 13,
    fontWeight: "700",
  },
  imageCard: {
    marginBottom: 18,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#ffffff",
    ...shadow,
  },
  mainImage: {
    width: IMAGE_CARD_WIDTH,
    height: IMAGE_CARD_WIDTH * 0.55,
  },
  placeholderImage: {
    width: IMAGE_CARD_WIDTH,
    height: IMAGE_CARD_WIDTH * 0.55,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F7F6",
  },
  thumbnailRow: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#F0F4F3",
  },
  thumbWrapper: {
    marginRight: 10,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  thumbSelected: {
    borderColor: "#CDE8E0",
  },
  thumb: {
    width: 64,
    height: 44,
  },
  thumbPlaceholder: {
    width: 64,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F7F6",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    ...shadow,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1565C0",
    marginLeft: 8,
  },
  sectionTitleSmall: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 12,
  },
  descriptionText: {
    color: "#37474F",
    lineHeight: 20,
    fontSize: 15,
    marginTop: 4,
  },
  rowSplit: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },
  metaBox: {
    width: "48%",
  },
  metaLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 6,
    fontWeight: "600",
  },
  chip: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  chipText: {
    fontWeight: "700",
    fontSize: 13,
  },
  difficultyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  difficultyIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  difficultyEmoji: {
    fontSize: 18,
  },
  difficultyText: {
    fontSize: 14,
    color: "#37474F",
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F4",
    marginVertical: 14,
  },
  assigneeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: "#E6F7F0",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 58,
    height: 58,
    borderRadius: 12,
  },
  avatarInitial: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1976D2",
  },
  assigneeText: {
    flex: 1,
  },
  assigneeName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F1720",
  },
  assigneeRole: {
    marginTop: 4,
    color: "#6B7280",
  },
  commentBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F6FBFA",
    borderRadius: 12,
    padding: 10,
  },
  commentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#FFEFEF",
    alignItems: "center",
    justifyContent: "center",
  },
  commentInitial: {
    fontSize: 16,
    fontWeight: "800",
    color: "#D32F2F",
  },
  commentInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#111827",
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#6C5CE7",
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#BDBDBD",
  },
  loadingComments: {
    marginVertical: 10,
  },
  commentsList: {
    marginBottom: 10,
  },
  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
  },
  commentContent: {
    flex: 1,
    marginLeft: 10,
  },
  commentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
  },
  commentDate: {
    fontSize: 12,
    color: "#6B7280",
  },
  commentText: {
    fontSize: 14,
    color: "#37474F",
    lineHeight: 18,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  progressSection: {
    marginTop: 4,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#37474F",
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: "700",
    color: "#2E7D32",
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: "#E0E0E0",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#2E7D32",
    borderRadius: 4,
  },
});

export default TaskDetailsScreen;
