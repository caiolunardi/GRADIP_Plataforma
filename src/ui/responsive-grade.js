/** Adaptação por viewport somente antes de o usuário escolher explicitamente um modo. */
export function chooseGradeVisual(current,mobile,userSelected) {
 if(userSelected)return current;
 return mobile?"agenda":"semana";
}
