import React, { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  StyleSheet,
} from "react-native";
import { X, Check } from "lucide-react-native";

interface SuccessModalProps {
  visible: boolean;
  onClose: () => void;
  onViewTasks: () => void;
}

const { width } = Dimensions.get("window");

const SuccessModal: React.FC<SuccessModalProps> = ({
  visible,
  onClose,
  onViewTasks,
}) => {
  const scale = useRef(new Animated.Value(0.85)).current;
  useEffect(() => {
    if (visible) {
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        friction: 7,
      }).start();
    } else {
      scale.setValue(0.85);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            { transform: [{ scale }], width: Math.min(360, width - 40) },
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={18} color="#64748B" />
          </TouchableOpacity>

          <View style={styles.iconWrap}>
            <View style={styles.iconBox}>
              <Check size={28} color="#fff" />
            </View>
          </View>

          <Text style={styles.title}>Task Has Been Created!</Text>
          <Text style={styles.subtitle}>
            Congratulations! Task has been created; view your task in the task
            management.
          </Text>

          <TouchableOpacity onPress={onViewTasks} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>View Task Management</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(8,10,15,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: "#F8FAFF",
    borderRadius: 18,
    paddingTop: 28,
    paddingBottom: 22,
    paddingHorizontal: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 12,
  },
  closeBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    padding: 6,
    zIndex: 10,
  },
  iconWrap: {
    marginTop: 8,
    marginBottom: 12,
    alignItems: "center",
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: "#7C3AED",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#7C3AED",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "#475569",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 18,
    paddingHorizontal: 6,
    lineHeight: 20,
  },
  primaryBtn: {
    width: "100%",
    backgroundColor: "#5B21B6",
    borderRadius: 30,
    paddingVertical: 14,
    alignItems: "center",
    shadowColor: "#5B21B6",
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 6,
    marginTop: 4,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});

export default SuccessModal;
