import type { IUserFull } from "car-parking-reservation-library";
import { useContext, useState } from "react";
import { ServiceContext } from "../services/service.context";
import { SearchTable } from "../wrapper/SearchTable";
import { UpdateUserDialog } from "./UpdateUserDialog";

interface UserTableRowProps {
  item: IUserFull;
}

function UserTableRow({ item }: UserTableRowProps) {
  const [user, setUser] = useState(item);

  function onChange(data: any) {
    setUser((prev) => ({ ...prev, ...data }));
  }

  return (
    <tr>
      <td>{user.id}</td>
      <td>
        {user.firstname} {user.lastname}
      </td>
      <td>{user.email}</td>
      <td>{user.phone_number}</td>
      <td>
        <UpdateUserDialog user={user} onChange={onChange} />
      </td>
    </tr>
  );
}

export function UserTable() {
  const serviceContext = useContext(ServiceContext);

  return (
    <SearchTable
      fetcher={(opts) => {
        const service = serviceContext.userService;
        return service.adminPagination(opts);
      }}
      renderRow={(item, index) => (
        <UserTableRow key={index} item={item}></UserTableRow>
      )}
      headers={["ID", "Name", "Email", "Phone Number", "Actions"]}
    ></SearchTable>
  );
}
