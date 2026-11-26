import { zodResolver } from "@hookform/resolvers/zod";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Controller, useForm } from "react-hook-form";
import { Button, Text, TextInput, View } from "react-native";
import { z } from "zod";

const schema = z.object({
  label: z.string().trim().min(1, "Enter a label."),
});

type FormValues = z.infer<typeof schema>;

function VerificationForm({ onSubmit }: { onSubmit: (values: FormValues) => void }) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { label: "" },
    resolver: zodResolver(schema),
  });

  return (
    <View>
      <Controller
        control={control}
        name="label"
        render={({ field: { onBlur, onChange, value } }) => (
          <TextInput
            accessibilityLabel="Verification label"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.label ? <Text>{errors.label.message}</Text> : null}
      <Button title="Submit verification" onPress={() => handleSubmit(onSubmit)()} />
    </View>
  );
}

it("integrates React Hook Form with Zod validation and transformed values", async () => {
  const onSubmit = jest.fn();
  await render(<VerificationForm onSubmit={onSubmit} />);

  await fireEvent.press(screen.getByRole("button", { name: "Submit verification" }));

  expect(await screen.findByText("Enter a label.")).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText("Verification label"), "  Ready  ");
  await fireEvent.press(screen.getByRole("button", { name: "Submit verification" }));

  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onSubmit.mock.calls[0]?.[0]).toEqual({ label: "Ready" });
  expect(screen.queryByText("Enter a label.")).toBeNull();
});
