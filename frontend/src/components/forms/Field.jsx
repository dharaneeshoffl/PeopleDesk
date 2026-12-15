export default function Field({ label, name, value, onChange, type = "text", placeholder, required = false, options, ...props }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}{required && <span className="ml-1 text-rose-500">*</span>}</label>
      {options ? (
        <select id={name} name={name} value={value} onChange={onChange} required={required} className="input" {...props}>
          <option value="">Select {label.toLowerCase()}</option>
          {options.map((option) => {
            const item = typeof option === "string" ? { value: option, label: option } : option;
            return <option key={item.value} value={item.value}>{item.label}</option>;
          })}
        </select>
      ) : (
        <input id={name} name={name} value={value ?? ""} onChange={onChange} type={type} placeholder={placeholder || `Enter ${label.toLowerCase()}`} required={required} className="input" {...props} />
      )}
    </div>
  );
}
