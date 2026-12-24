import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  FlatList,
  Alert,
  RefreshControl,
  Modal,
  SafeAreaView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";
import {
  Clipboard,
  Calendar,
  CheckSquare,
  Clock,
  PlusCircle,
  Smile,
  Users,
  Frown,
  Meh,
} from "lucide-react-native";
import AddTask from "../components/AddTask";

const { width } = Dimensions.get("window");

const SmallStat = ({ icon, label, value, color }: any) => (
  <View style={styles.statCard}>
    <View style={[styles.statTop, { backgroundColor: color }]}>{icon}</View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const TaskCard = ({ item, onPress, onUpdateStatus }: any) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getProgress = () => {
    switch (item.status) {
      case "To Do":
        return 0;
      case "In Progress":
        return 50;
      case "Done":
        return 100;
      default:
        return 0;
    }
  };

  const renderActionButton = () => {
    if (item.status === "To Do") {
      return (
        <TouchableOpacity
          style={[styles.actionButton, styles.startButton]}
          onPress={() => onUpdateStatus(item._id, "In Progress")}
        >
          <Text style={styles.actionButtonText}>Start</Text>
        </TouchableOpacity>
      );
    } else if (item.status === "In Progress") {
      return (
        <TouchableOpacity
          style={[styles.actionButton, styles.completeButton]}
          onPress={() => onUpdateStatus(item._id, "Done")}
        >
          <Text style={styles.actionButtonText}>Complete</Text>
        </TouchableOpacity>
      );
    }
    return null;
  };

  return (
    <View style={styles.taskCard}>
      <TouchableOpacity style={styles.taskTouchable} onPress={onPress}>
        <View style={styles.taskLeft}>
          <View style={styles.taskIconWrap}>
            <Clipboard size={18} color="#6B46FF" />
          </View>
        </View>
        <View style={styles.taskBody}>
          <View style={styles.taskHeader}>
            <Text
              style={styles.taskTitle}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {item.title}
            </Text>
            <View style={styles.badgeRow}>
              <View style={styles.statusBadge}>
                <Clock size={12} color="#6B46FF" />
                <Text style={styles.statusText}>{item.status}</Text>
              </View>
              <View style={styles.priorityBadge}>
                <Text style={styles.priorityText}>{item.priority}</Text>
              </View>
            </View>
          </View>
          <View style={styles.taskFooter}>
            <View style={styles.meta}>
              <Text style={styles.metaText}>
                Created: {formatDate(item.createdAt)}
              </Text>
              <Text style={styles.metaDot}>•</Text>
              <Text style={styles.metaText}>
                By: {item.createdBy?.name || "Unknown"}
              </Text>
            </View>
          </View>
          <View style={styles.progressBarBackground}>
            <View
              style={[styles.progressFill, { width: `${getProgress()}%` }]}
            />
          </View>
        </View>
      </TouchableOpacity>
      {renderActionButton()}
    </View>
  );
};

interface Task {
  _id: string;
  title: string;
  status: string;
  priority: string;
  createdAt: string;
  createdBy: {
    name: string;
  };
  progress: number;
}

export default function TaskScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [tab, setTab] = useState("To Do");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [counts, setCounts] = useState({ todo: 0, inprogress: 0, done: 0 });
  const [showModal, setShowModal] = useState(false);

  const fetchTasks = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const response = await fetch("https://employ-trac.onrender.com/tasks/my", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (response.ok) {
        setTasks(data);
        // Calculate counts
        const todoCount = data.filter(
          (task: Task) => task.status === "To Do"
        ).length;
        const inProgressCount = data.filter(
          (task: Task) => task.status === "In Progress"
        ).length;
        const doneCount = data.filter(
          (task: Task) => task.status === "Done"
        ).length;
        setCounts({
          todo: todoCount,
          inprogress: inProgressCount,
          done: doneCount,
        });
      } else {
        Alert.alert("Error", data.error || "Failed to fetch tasks");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTasks();
    setRefreshing(false);
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      const token = await AsyncStorage.getItem("token");
      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );
      if (response.ok) {
        await fetchTasks(); // Refresh the tasks list
      } else {
        Alert.alert("Error", "Failed to update task status");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to update task status");
    }
  };

  const filteredTasks = tasks.filter((t: Task) => t.status === tab);

  const getTaskStatus = () => {
    const total = counts.todo + counts.inprogress + counts.done;
    const completed = counts.done;
    if (total === 0)
      return { text: "Good", icon: <Smile size={12} color="#1B873F" /> };
    if (completed === total)
      return { text: "Good", icon: <Smile size={12} color="#1B873F" /> };
    if (completed >= total / 2)
      return { text: "Okay", icon: <Meh size={12} color="#FFA500" /> };
    return { text: "Poor", icon: <Frown size={12} color="#FF0000" /> };
  };

  const getSmiley = () => {
    const total = counts.todo + counts.inprogress + counts.done;
    const completed = counts.done;
    if (total === 0 || completed === total) return "😊";
    if (completed >= total / 2) return "😐";
    return "😢";
  };

  const renderHeader = () => (
    <View>
      <LinearGradient
        colors={["#7B61FF", "#5B3BFF"]}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.title}>Challenges Awaiting</Text>
            <Text style={styles.subtitle}>Let's tackle your to do list</Text>
          </View>
          <View style={styles.headerIcon}>
            <Users size={22} color="white" />
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <SmallStat
              icon={<CheckSquare size={16} color="white" />}
              label="To Do"
              value={counts.todo}
              color="#6B46FF"
            />
            <SmallStat
              icon={<Clock size={16} color="white" />}
              label="In Progress"
              value={counts.inprogress}
              color="#2196F3"
            />
            <SmallStat
              icon={<Clipboard size={16} color="white" />}
              label="Done"
              value={counts.done}
              color="#34C759"
            />
          </View>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <View style={styles.sprintCard}>
          <View style={styles.sprintHeader}>
            <Text style={styles.sprintTitle}>Sprint Burnout Stats</Text>
            <View style={styles.goodPill}>
              {getTaskStatus().icon}
              <Text style={styles.goodText}>{getTaskStatus().text}</Text>
            </View>
          </View>
          <Text style={styles.sprintDesc}>
            You've completed 4 more tasks than usual, maintain your task with
            your supervisor
          </Text>
          <View style={styles.sprintProgressRow}>
            <Text style={styles.smiley}>{getSmiley()}</Text>
            <View style={styles.sprintProgressBar}>
              <View
                style={[
                  styles.sprintProgressFill,
                  {
                    width: `${counts.todo + counts.inprogress + counts.done === 0 ? 0 : (counts.done / (counts.todo + counts.inprogress + counts.done)) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        <View style={styles.tabContainer}>
          {["To Do", "In Progress", "Done"].map((tabName) => (
            <TouchableOpacity
              key={tabName}
              onPress={() => setTab(tabName)}
              style={[styles.tab, tab === tabName && styles.activeTab]}
            >
              <Text
                style={[
                  styles.tabText,
                  tab === tabName && styles.activeTabText,
                ]}
              >
                {tabName}
              </Text>
              <View
                style={[
                  styles.badge,
                  tab === tabName ? styles.activeBadge : styles.inactiveBadge,
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    tab === tabName && styles.activeBadgeText,
                  ]}
                >
                  {tabName === "To Do"
                    ? counts.todo
                    : tabName === "In Progress"
                      ? counts.inprogress
                      : counts.done}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchTasks();
            }}
          />
        }
      >
        {renderHeader()}

        <View style={styles.listSection}>
          {filteredTasks.map((item) => (
            <TaskCard
              key={item._id}
              item={item}
              onPress={() =>
                navigation.navigate("TaskDetail", { taskId: item._id })
              }
              onUpdateStatus={updateTaskStatus}
            />
          ))}
          {filteredTasks.length === 0 && (
            <View style={styles.emptyState}>
              <Clock size={48} color="#cbd5e1" />
              <Text style={styles.emptyText}>No records found in {tab}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        style={styles.createButton}
        onPress={() => setShowModal(true)}
      >
        <LinearGradient
          colors={["#8E6BFF", "#6B46FF"]}
          style={styles.createGradient}
        >
          <PlusCircle size={20} color="white" />
          <Text style={styles.createText}>Create Task</Text>
        </LinearGradient>
      </TouchableOpacity>

      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <AddTask onClose={() => setShowModal(false)} onSubmit={fetchTasks} />
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F6F7FB" },
  scroll: { paddingBottom: 40 },
  header: {
    paddingTop: 60,
    paddingBottom: 18,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  title: { color: "white", fontSize: 22, fontWeight: "700" },
  subtitle: { color: "rgba(255,255,255,0.9)", marginTop: 4 },
  headerIcon: {
    backgroundColor: "rgba(255,255,255,0.12)",
    padding: 8,
    borderRadius: 20,
  },
  summaryCard: {
    marginTop: 8,
    backgroundColor: "white",
    borderRadius: 16,
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    elevation: 2,
  },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  statCard: {
    width: (width - 64) / 3,
    alignItems: "center",
    paddingVertical: 8,
  },
  statTop: { padding: 8, borderRadius: 10, marginBottom: 8 },
  statValue: { fontSize: 18, fontWeight: "700", color: "#212121" },
  statLabel: { color: "#7B7B7B", marginTop: 4, fontSize: 12 },
  content: { paddingHorizontal: 10, marginTop: 10 },
  sprintCard: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 14,
  },
  sprintHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sprintTitle: { fontWeight: "700", color: "#212121" },
  goodPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E9FFF0",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  goodText: {
    color: "#1B873F",
    marginLeft: 6,
    fontWeight: "600",
    fontSize: 12,
  },
  sprintDesc: { color: "#6B6B6B", marginTop: 8, fontSize: 13 },
  sprintProgressRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  smiley: { fontSize: 20, marginRight: 10 },
  sprintProgressBar: {
    flex: 1,
    height: 8,
    backgroundColor: "#F0F0F0",
    borderRadius: 6,
    overflow: "hidden",
  },
  sprintProgressFill: {
    height: 8,
    backgroundColor: "#6B46FF",
    borderRadius: 6,
  },
  tabs: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    marginHorizontal: 0,
  },
  tabActive: { backgroundColor: "#6B46FF" },
  tabText: { fontSize: 14, fontWeight: "600", color: "#64748b" },
  tabTextActive: { color: "white" },
  tabBadge: {
    position: "absolute",
    right: 12,
    top: 4,
    backgroundColor: "#FF5A7A",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tabBadgeText: { color: "white", fontSize: 10, fontWeight: "600" },
  taskCard: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 14,
    padding: 16,
    alignItems: "flex-start",
    marginBottom: 12,
  },
  taskLeft: { width: 50, alignItems: "center" },
  taskIconWrap: { backgroundColor: "#F4F0FF", padding: 10, borderRadius: 12 },
  taskBody: { flex: 1, paddingLeft: 10 },
  taskHeader: {
    flexDirection: "column",
    alignItems: "flex-start",
  },
  taskTitle: { fontWeight: "700", color: "#212121", marginBottom: 8 },
  badgeRow: { flexDirection: "row", alignItems: "center" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF7FF",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    marginRight: 8,
  },
  statusText: {
    marginLeft: 6,
    color: "#1976D2",
    fontWeight: "700",
    fontSize: 12,
  },
  priorityBadge: {
    backgroundColor: "#FFEAEA",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
  },
  priorityText: { color: "#D32F2F", fontWeight: "700", fontSize: 12 },
  taskFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  avatars: { flexDirection: "row", width: 120 },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "white",
    position: "relative",
  },
  meta: { flexDirection: "row", alignItems: "center" },
  metaText: { color: "#9E9E9E", fontSize: 12 },
  metaDot: { color: "#9E9E9E", marginHorizontal: 6 },
  progressBarBackground: {
    height: 6,
    backgroundColor: "#F1F1F1",
    borderRadius: 6,
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: { height: 6, backgroundColor: "#6B46FF" },
  createButton: {
    position: "absolute",
    bottom: 18,
    left: 18,
    right: 18,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
  },
  createGradient: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  createText: { color: "white", fontWeight: "700", marginLeft: 10 },
  taskTouchable: { flex: 1 },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 12,
    alignSelf: "flex-end",
  },
  startButton: { backgroundColor: "#2196F3" },
  completeButton: { backgroundColor: "#34C759" },
  actionButtonText: { color: "white", fontWeight: "600", fontSize: 12 },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    margin: 20,
    padding: 6,
    borderRadius: 16,
    justifyContent: "space-around",
  },
  activeTab: { backgroundColor: "#6366f1", paddingHorizontal: 10 },
  activeTabText: { color: "white" },
  badge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activeBadge: { backgroundColor: "#ef4444" },
  inactiveBadge: { backgroundColor: "#cbd5e1" },
  badgeText: { fontSize: 10, fontWeight: "bold", color: "white" },
  activeBadgeText: { color: "white" },
  listSection: { paddingHorizontal: 18, marginTop: 10 },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },
  emptyText: { color: "#cbd5e1", fontSize: 16, textAlign: "center" },
});
