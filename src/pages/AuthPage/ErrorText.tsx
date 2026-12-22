const ErrorText = (props: { text?: string }) => {
  const { text } = props
  return text ? (
    <span role="alert" className="error">
      {text}
    </span>
  ) : null
}

export default ErrorText
