import AsyncStorage from '@react-native-async-storage/async-storage';

const STUDENT_VERIFICATION_COMPLETED_KEY = '@giut/student-verification-completed';

export async function hasCompletedStudentVerification() {
  try {
    return (await AsyncStorage.getItem(STUDENT_VERIFICATION_COMPLETED_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function rememberStudentVerification() {
  await AsyncStorage.setItem(STUDENT_VERIFICATION_COMPLETED_KEY, 'true');
}

export async function forgetStudentVerification() {
  await AsyncStorage.removeItem(STUDENT_VERIFICATION_COMPLETED_KEY);
}
