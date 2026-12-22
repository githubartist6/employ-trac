// import React, { useState, useRef } from "react";
// import {
//   View,
//   Text,
//   TouchableOpacity,
//   Dimensions,
//   FlatList,
//   StyleSheet,
//   SafeAreaView,
//   Image,
// } from "react-native";
// import { LinearGradient } from "expo-linear-gradient";
// import { useSharedValue } from "react-native-reanimated";

// const { width, height } = Dimensions.get("window");

// const DATA = [
//   {
//     id: "1",
//     title: "Welcome to Workmate!",
//     description:
//       "Make Smart Decisions! Set clear timelines for projects and celebrate your achievements!",

//     colors: ["#8B5CF6", "#6366F1"] as const,
//   },
//   {
//     id: "2",
//     title: "Manage Stress Effectively",
//     description:
//       "Stay Balanced! Track your workload and maintain a healthy stress level with ease.",

//     colors: ["#7C3AED", "#4F46E5"] as const,
//   },
//   {
//     id: "3",
//     title: "Plan for Success",
//     description:
//       "Your Journey Starts Here! Earn achievement badges as you conquer your tasks.",

//     colors: ["#6D28D9", "#4338CA"] as const,
//   },
//   {
//     id: "4",
//     title: "Navigate Your Work Journey",
//     description:
//       "Increase your work management & career development radically.",
//     colors: ["#5B21B6", "#3730A3"] as const,
//   },
// ];

// const OnboardingItem = ({ item }: { item: (typeof DATA)[0] }) => {
//   return (
//     <View
//       style={{
//         width,
//         flex: 1,
//         alignItems: "center",
//         justifyContent: "center",
//         padding: 2,
//       }}
//     >
//       {/* Images above text */}
//       <View
//         style={{ position: "relative", alignSelf: "center", marginTop: 50 }}
//       >
//         <Image
//           source={require("../../assets/Today Meeting.png")}
//           style={{
//             width: 300,
//             height: 400,
//             objectFit: "contain",
//           }}
//         />
//         <Image
//           source={require("../../assets/Today Task.png")}
//           style={{
//             position: "absolute",
//             left: 85,
//             top: 8,
//             width: 220,
//             height: 400,
//             objectFit: "contain",
//           }}
//         />
//       </View>
//       <View style={styles.textContainer}>
//         <Text style={styles.title}>{item.title}</Text>
//         <Text style={styles.description}>{item.description}</Text>
//       </View>
//     </View>
//   );
// };

// const OnboardingScreen = () => {
//   const [currentIndex, setCurrentIndex] = useState(0);
//   const scrollX = useSharedValue(0);
//   const slidesRef = useRef<FlatList>(null);

//   const handleNext = () => {
//     if (currentIndex < DATA.length - 1) {
//       slidesRef.current?.scrollToIndex({ index: currentIndex + 1 });
//     }
//   };

//   const handleSkip = () => {
//     slidesRef.current?.scrollToIndex({ index: DATA.length - 1 });
//   };

//   return (
//     <View style={styles.container}>
//       <LinearGradient
//         colors={DATA[currentIndex].colors as const}
//         style={StyleSheet.absoluteFill}
//       />

//       <SafeAreaView style={{ flex: 1 }}>
//         <FlatList
//           data={DATA}
//           renderItem={({ item }) => <OnboardingItem item={item} />}
//           horizontal
//           showsHorizontalScrollIndicator={false}
//           pagingEnabled
//           bounces={false}
//           keyExtractor={(item) => item.id}
//           onScroll={(event) => {
//             scrollX.value = event.nativeEvent.contentOffset.x;
//           }}
//           onMomentumScrollEnd={(event) => {
//             const index = Math.round(event.nativeEvent.contentOffset.x / width);
//             setCurrentIndex(index);
//           }}
//           ref={slidesRef}
//         />

//         {/* Footer */}
//         <View style={styles.footer}>
//           {/* Pagination */}
//           <View style={styles.pagination}>
//             {DATA.map((_, i) => (
//               <View
//                 key={i}
//                 style={[
//                   styles.dot,
//                   {
//                     width: i === currentIndex ? 20 : 8,
//                     opacity: i === currentIndex ? 1 : 0.4,
//                   },
//                 ]}
//               />
//             ))}
//           </View>

//           {currentIndex === DATA.length - 1 ? (
//             <View style={styles.buttonGroup}>
//               <TouchableOpacity style={styles.primaryButton}>
//                 <Text style={styles.primaryButtonText}>Sign In</Text>
//               </TouchableOpacity>
//               <TouchableOpacity style={styles.outlineButton}>
//                 <Text style={styles.outlineButtonText}>Sign Up</Text>
//               </TouchableOpacity>
//             </View>
//           ) : (
//             <View style={styles.buttonGroup}>
//               <TouchableOpacity
//                 style={styles.primaryButton}
//                 onPress={handleNext}
//               >
//                 <Text style={styles.primaryButtonText}>Next</Text>
//               </TouchableOpacity>
//               <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
//                 <Text style={styles.skipButtonText}>Skip</Text>
//               </TouchableOpacity>
//             </View>
//           )}
//         </View>
//       </SafeAreaView>
//     </View>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
//   mockLines: {
//     width: "100%",
//     marginTop: 30,
//     gap: 12,
//   },
//   line: {
//     height: 8,
//     backgroundColor: "rgba(255,255,255,0.2)",
//     borderRadius: 4,
//   },
//   textContainer: {
//     // paddingHorizontal: 40,
//     alignItems: "center",
//     // marginTop: 40,
//   },
//   title: {
//     fontSize: 28,
//     fontWeight: "800",
//     color: "white",
//     textAlign: "center",
//     marginBottom: 16,
//   },
//   description: {
//     fontSize: 16,
//     color: "rgba(255,255,255,0.8)",
//     textAlign: "center",
//     lineHeight: 24,
//   },
//   footer: {
//     paddingHorizontal: 20,
//     paddingBottom: 40,
//   },
//   pagination: {
//     flexDirection: "row",
//     height: 64,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   dot: {
//     height: 8,
//     borderRadius: 4,
//     backgroundColor: "white",
//     marginHorizontal: 4,
//   },
//   buttonGroup: {
//     gap: 12,
//   },
//   primaryButton: {
//     backgroundColor: "white",
//     height: 56,
//     borderRadius: 28,
//     justifyContent: "center",
//     alignItems: "center",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.1,
//     shadowRadius: 8,
//   },
//   primaryButtonText: {
//     color: "#6366F1",
//     fontSize: 18,
//     fontWeight: "700",
//   },
//   outlineButton: {
//     height: 56,
//     borderRadius: 28,
//     borderWidth: 1,
//     borderColor: "rgba(255,255,255,0.5)",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   outlineButtonText: {
//     color: "white",
//     fontSize: 18,
//     fontWeight: "600",
//   },
//   skipButton: {
//     alignItems: "center",
//     paddingVertical: 10,
//   },
//   skipButtonText: {
//     color: "rgba(255,255,255,0.7)",
//     fontSize: 16,
//     fontWeight: "500",
//   },
// });

// export default OnboardingScreen;

import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import { NavigationProp } from "@react-navigation/native";
const SplashScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to HRMS</Text>
      <Text style={styles.subtitle}>
        Your comprehensive Human Resource Management System
      </Text>
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate("GetStarted" as never)}
      >
        <Text style={styles.buttonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#3B82F6", // blue-500
  },
  title: {
    color: "white",
    fontSize: 36,
    fontWeight: "bold",
    marginBottom: 16,
  },
  subtitle: {
    color: "white",
    fontSize: 18,
    marginBottom: 48,
    textAlign: "center",
    paddingHorizontal: 16,
  },
  button: {
    backgroundColor: "white",
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 8,
  },
  buttonText: {
    color: "#3B82F6", // blue-500
    fontSize: 18,
    fontWeight: "600",
  },
});

export default SplashScreen;
