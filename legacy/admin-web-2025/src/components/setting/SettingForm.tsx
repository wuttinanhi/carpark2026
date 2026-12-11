 
import { useContext, useEffect, useState } from "react";
import { Button, Container } from "react-bootstrap";
import { toast } from "react-toastify";
import { ServiceContext } from "../services/service.context";
import { ErrorRender } from "../wrapper/ErrorRender";
import { FormWrapper, type IInputType } from "../wrapper/FormWrapper";

export function SettingForm() {
  const serviceContext = useContext(ServiceContext);

  const [formData, setFormData] = useState<any>(null);
  const [saveDisabled, setSaveDisabled] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  async function loadData() {
    const setting = await serviceContext.settingService.get();
    setFormData(setting);
  }

  async function onSave() {
    try {
      setSaveDisabled(true);

      await serviceContext.settingService.adminUpdate(formData);

      toast("Updated settings", {
        position: "bottom-center",
        type: "success",
      });
    } catch (err) {
      setError(err as any);
    } finally {
      setSaveDisabled(false);
    }
  }

  function onChange(data: any) {
    setFormData((prev: any) => ({ ...prev, ...data }));
  }

  useEffect(() => {
    loadData();
  }, []);

  if (!formData) return null;

  return (
    <>
      <ErrorRender error={error} />
      <Container className="container-sm">
        <FormWrapper
          formData={formData}
          inputTypes={SettingFormInputTypes}
          onFormChange={onChange}
        />

        <Button
          variant="primary"
          className="mt-5"
          onClick={onSave}
          disabled={saveDisabled}
        >
          Save
        </Button>
      </Container>
    </>
  );
}

const SettingFormInputTypes: IInputType[] = [
  {
    apiField: "charge_within_hour",
    header: "Charge within hour",
    placeholder: "Charge within hour",
    type: "number",
    required: true,
  },
  {
    apiField: "charge_more_than_a_hour",
    header: "Charge more than a hour",
    placeholder: "Charge more than a hour",
    type: "number",
    required: true,
  },
  {
    apiField: "charge_more_than_a_day",
    header: "Charge more than a day",
    placeholder: "Charge more than a day",
    type: "number",
    required: true,
  },
];
