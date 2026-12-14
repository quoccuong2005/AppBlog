export function validateNewPassword(password: string, confirmation: string) {
  if (password.length < 6) {
    throw new Error('Mật khẩu mới cần ít nhất 6 ký tự.');
  }
  if (password !== confirmation) {
    throw new Error('Hai mật khẩu chưa khớp.');
  }
}
